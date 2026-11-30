#include "ApeTrafficActor.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeTraffic, Log, All);

AApeTrafficActor::AApeTrafficActor()
{
	PrimaryActorTick.bCanEverTick = true;
	PrimaryActorTick.TickGroup = TG_PrePhysics;
	Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	RootComponent = Root;
	Bodies = CreateDefaultSubobject<UInstancedStaticMeshComponent>(TEXT("Bodies"));
	Bodies->SetupAttachment(Root);
	Bodies->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
	Bodies->SetMobility(EComponentMobility::Movable);
	Bodies->NumCustomDataFloats = 0;
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (Cube.Succeeded()) Bodies->SetStaticMesh(Cube.Object);
}

void AApeTrafficActor::Build(const FApeWorldData& World, int32 CarCount, int32 Seed)
{
	Lanes.Reset();
	Cars.Reset();
	Bodies->ClearInstances();
	Rng.Initialize(Seed);

	for (const FApeRoad& R : World.Roads)
	{
		const FVector D = (R.End - R.Start).GetSafeNormal2D();
		if (D.IsNearlyZero()) continue;
		const FVector Right(-D.Y, D.X, 0.f); /* UE is left-handed: (-y, x) is to the right of travel */
		const float Off = FMath::Min(LaneOffsetCm, R.WidthCm * 0.25f) * (bDriveOnLeft ? -1.f : 1.f);
		FApeLane Fwd; Fwd.A = R.Start + Right * Off; Fwd.B = R.End + Right * Off;
		FApeLane Back; Back.A = R.End - Right * Off; Back.B = R.Start - Right * Off;
		Fwd.Length = FVector::Dist2D(Fwd.A, Fwd.B); Back.Length = FVector::Dist2D(Back.A, Back.B);
		Lanes.Add(Fwd); Lanes.Add(Back);
	}
	/* Connect lane ends to lane starts that meet (not straight back along the same road). */
	for (int32 i = 0; i < Lanes.Num(); ++i)
	{
		for (int32 j = 0; j < Lanes.Num(); ++j)
		{
			if (i == j || (i ^ 1) == j) continue;
			if (FVector::Dist2D(Lanes[i].B, Lanes[j].A) < JunctionSnapCm) Lanes[i].Next.Add(j);
		}
		if (Lanes[i].Next.Num() == 0) Lanes[i].Next.Add(i ^ 1); /* dead end: U-turn */
	}
	if (Lanes.Num() == 0) { UE_LOG(LogApeTraffic, Warning, TEXT("No roads in %s: no traffic"), *World.WorldId.ToString()); return; }

	for (int32 c = 0; c < CarCount; ++c)
	{
		FApeAmbientCar Car;
		Car.Lane = Rng.RandHelper(Lanes.Num());
		Car.S = Rng.FRandRange(0.f, Lanes[Car.Lane].Length);
		Car.Cruise = Rng.FRandRange(800.f, 1300.f);
		Car.Speed = Car.Cruise * 0.5f;
		Car.Variant = Rng.RandHelper(4);
		Cars.Add(Car);
		Bodies->AddInstance(FTransform::Identity, true);
	}
	UE_LOG(LogApeTraffic, Log, TEXT("Traffic %s: %d lanes, %d cars"), *World.WorldId.ToString(), Lanes.Num(), Cars.Num());
}

void AApeTrafficActor::Tick(float Dt)
{
	Super::Tick(Dt);
	if (Cars.Num() == 0) return;
	Dt = FMath::Min(Dt, 0.1f);

	/* Car following: gap to the nearest car ahead on the same lane (O(n^2) is fine below ~150 cars). */
	for (int32 i = 0; i < Cars.Num(); ++i)
	{
		FApeAmbientCar& C = Cars[i];
		float Gap = TNumericLimits<float>::Max();
		for (int32 j = 0; j < Cars.Num(); ++j)
		{
			if (i == j || Cars[j].Lane != C.Lane) continue;
			const float d = Cars[j].S - C.S;
			if (d > 0.f) Gap = FMath::Min(Gap, d);
		}
		const float Desired = Gap < MinGapCm ? 0.f : (Gap < MinGapCm * 2.5f ? C.Cruise * (Gap - MinGapCm) / (MinGapCm * 1.5f) : C.Cruise);
		const float Accel = Desired > C.Speed ? 300.f : 900.f; /* cm/s^2 */
		C.Speed = FMath::FInterpConstantTo(C.Speed, Desired, Dt, Accel);
		C.S += C.Speed * Dt;
		while (C.S > Lanes[C.Lane].Length)
		{
			C.S -= Lanes[C.Lane].Length;
			const TArray<int32>& N = Lanes[C.Lane].Next;
			C.Lane = N[Rng.RandHelper(N.Num())];
		}
	}

	/* Push transforms (car body ~4.4 x 1.8 x 1.5 m from the unit cube). */
	for (int32 i = 0; i < Cars.Num(); ++i)
	{
		const FApeAmbientCar& C = Cars[i];
		const FApeLane& L = Lanes[C.Lane];
		const FVector Dir = (L.B - L.A).GetSafeNormal2D();
		const FVector P = L.A + Dir * C.S + FVector(0.f, 0.f, 80.f);
		Bodies->UpdateInstanceTransform(i, FTransform(Dir.Rotation(), P, FVector(4.4f, 1.8f, 1.5f)), true, false, true);
	}
	Bodies->MarkRenderStateDirty();
}
