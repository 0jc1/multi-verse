#include "ApeNPCSimSubsystem.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeNPC, Log, All);

void UApeNPCSimSubsystem::Populate(const FApeWorldData& World, int32 GenericCount, int32 Seed)
{
	Residents.Reset();
	Venues.Reset();
	FRandomStream Rng(Seed);
	for (const FApePlace& P : World.Places) Venues.Add(P.Location);
	for (const FApeInteractable& I : World.Interactables) if (!I.Venue.IsEmpty()) Venues.Add(I.Location);
	if (Venues.Num() == 0) Venues.Add(FVector::ZeroVector);

	/* Homes for generic residents: building block-outs (door at the block edge). */
	TArray<FVector> Doors;
	for (const FApeBlock& B : World.Blockout)
	{
		const FVector S = B.Bounds.GetSize();
		if (S.X > 400.f && S.Y > 400.f && S.Z > 250.f) Doors.Add(FVector(B.Bounds.Min.X - 60.f, B.Bounds.GetCenter().Y, 0.f));
	}
	if (Doors.Num() == 0) Doors = Venues;

	auto Add = [&](FName Id, const FVector& Start)
	{
		FApeResident& R = Residents.AddDefaulted_GetRef();
		R.Index = Residents.Num() - 1;
		R.NpcId = Id;
		R.Location = Start;
		R.Home = Id.IsNone() ? Doors[Rng.RandHelper(Doors.Num())] : Start;
		R.WorkPlace = Id.IsNone() ? Venues[Rng.RandHelper(Venues.Num())] : Start; /* named NPCs work where they stand */
		R.LeisurePlace = Venues[Rng.RandHelper(Venues.Num())];
		R.WorkStart = 420 + Rng.RandHelper(240);
		R.WorkEnd = R.WorkStart + 360 + Rng.RandHelper(180);
		R.WalkSpeedCm = Rng.FRandRange(105.f, 150.f);
		R.Hunger = Rng.FRandRange(0.5f, 1.f); R.Energy = Rng.FRandRange(0.6f, 1.f); R.Social = Rng.FRandRange(0.4f, 1.f);
		R.Target = R.Location;
	};
	for (const FApeNpcSpawn& S : World.NpcSpawns) Add(S.NpcId, S.Location);
	for (int32 i = 0; i < GenericCount; ++i) Add(NAME_None, Doors[Rng.RandHelper(Doors.Num())]);
	UE_LOG(LogApeNPC, Log, TEXT("NPC sim %s: %d residents (%d named), %d venues"), *World.WorldId.ToString(), Residents.Num(), World.NpcSpawns.Num(), Venues.Num());
}

EApeActivity UApeNPCSimSubsystem::ChooseActivity(const FApeResident& R) const
{
	const int32 T = static_cast<int32>(TimeOfDay);
	if (!R.NpcId.IsNone() && T >= 480 && T < 1380) return EApeActivity::Work; /* named NPCs keep their post, like the browser */
	if (R.Energy < 0.2f || T < 360 || T >= 1410) return EApeActivity::Sleep;
	if (R.Hunger < 0.3f) return EApeActivity::Eat;
	if (T >= R.WorkStart && T < R.WorkEnd) return EApeActivity::Work;
	if (R.Social < 0.4f) return EApeActivity::Socialise;
	return EApeActivity::Wander;
}

FVector UApeNPCSimSubsystem::TargetFor(const FApeResident& R, EApeActivity A) const
{
	switch (A)
	{
	case EApeActivity::Sleep: return R.Home;
	case EApeActivity::Work: return R.WorkPlace;
	case EApeActivity::Eat:
	case EApeActivity::Socialise: return R.LeisurePlace;
	default: return Venues[(R.Index * 7919 + static_cast<int32>(TimeOfDay / 30.f)) % Venues.Num()];
	}
}

int32 UApeNPCSimSubsystem::CountInTier(EApeSimTier T) const
{
	int32 N = 0;
	for (const FApeResident& R : Residents) N += R.Tier == T;
	return N;
}

void UApeNPCSimSubsystem::Tick(float DeltaTime)
{
	if (Residents.Num() == 0) return;
	const float GameMinutes = DeltaTime * TimeScale;
	TimeOfDay = FMath::Fmod(TimeOfDay + GameMinutes, 1440.f);

	/* Re-tier 4x a second; cap the number of Full actors (nearest first). */
	TierTimer += DeltaTime;
	if (TierTimer >= 0.25f)
	{
		TierTimer = 0.f;
		TArray<TPair<float, int32>> Near;
		for (FApeResident& R : Residents)
		{
			const float D = FVector::Dist2D(R.Location, Focus);
			const EApeSimTier Old = R.Tier;
			R.Tier = D < NearRadiusCm ? EApeSimTier::Near : EApeSimTier::Statistical;
			if (D < FullRadiusCm && R.Activity != EApeActivity::Sleep) Near.Emplace(D, R.Index);
			if (Old == EApeSimTier::Full) R.Tier = EApeSimTier::Full; /* resolved below */
		}
		Near.Sort([](const TPair<float, int32>& A, const TPair<float, int32>& B) { return A.Key < B.Key; });
		TSet<int32> Keep;
		for (int32 i = 0; i < FMath::Min(Near.Num(), MaxFullActors); ++i) Keep.Add(Near[i].Value);
		for (FApeResident& R : Residents)
		{
			const bool bWasFull = R.Tier == EApeSimTier::Full;
			const bool bFull = Keep.Contains(R.Index);
			if (bFull) R.Tier = EApeSimTier::Full;
			else if (bWasFull) R.Tier = FVector::Dist2D(R.Location, Focus) < NearRadiusCm ? EApeSimTier::Near : EApeSimTier::Statistical;
			if (bFull != bWasFull) OnTierChanged.Broadcast(R.Index);
		}
	}

	/* Needs and decisions: Full/Near every tick, Statistical once per game minute. */
	StatTimer += GameMinutes;
	const bool bStatStep = StatTimer >= 1.f;
	const float StatMinutes = StatTimer;
	if (bStatStep) StatTimer = 0.f;
	for (FApeResident& R : Residents)
	{
		const bool bLive = R.Tier != EApeSimTier::Statistical;
		if (!bLive && !bStatStep) continue;
		const float M = bLive ? GameMinutes : StatMinutes;
		R.Hunger = FMath::Clamp(R.Hunger - M / 480.f, 0.f, 1.f);
		R.Energy = FMath::Clamp(R.Energy - M / 1100.f, 0.f, 1.f);
		R.Social = FMath::Clamp(R.Social - M / 600.f, 0.f, 1.f);

		const EApeActivity A = ChooseActivity(R);
		if (A != R.Activity) { R.Activity = A; R.Target = TargetFor(R, A); }

		const FVector To = R.Target - R.Location;
		const float Dist = To.Size2D();
		if (Dist > 80.f)
		{
			if (R.Tier == EApeSimTier::Statistical) R.Location = R.Target; /* off-screen: arrive instantly */
			else if (R.Tier == EApeSimTier::Near) R.Location += To.GetSafeNormal2D() * FMath::Min(Dist, R.WalkSpeedCm * DeltaTime);
			/* Full: the actor's movement component walks; the actor writes its location back. */
		}
		else
		{
			switch (R.Activity) /* satisfy the need at the destination */
			{
			case EApeActivity::Sleep: R.Energy = FMath::Min(1.f, R.Energy + M / 400.f); break;
			case EApeActivity::Eat: R.Hunger = FMath::Min(1.f, R.Hunger + M / 20.f); break;
			case EApeActivity::Socialise: R.Social = FMath::Min(1.f, R.Social + M / 30.f); break;
			case EApeActivity::Wander: R.Target = TargetFor(R, EApeActivity::Wander); break;
			default: break;
			}
		}
	}
}
