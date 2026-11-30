#include "ApeGameMode.h"
#include "ApeCharacter.h"
#include "ApeVehicles.h"
#include "ApeNpcActor.h"
#include "ApeGraphicsPresets.h"
#include "ApeWorldBlockoutActor.h"
#include "ApeTrafficActor.h"
#include "ApeNPCSimSubsystem.h"
#include "ApeSharedContentSubsystem.h"
#include "ApeEconomySubsystem.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Engine/Canvas.h"
#include "Engine/DirectionalLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Engine/PostProcessVolume.h"
#include "Engine/SkyLight.h"
#include "Engine/TargetPoint.h"
#include "Engine/Engine.h"
#include "EngineUtils.h"
#include "GameFramework/PlayerController.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeGame, Log, All);

namespace
{
	/* Countries that drive on the left, by browser world id. */
	bool DrivesOnLeft(FName World)
	{
		static const TSet<FName> Left = { TEXT("chiang_mai"), TEXT("pai"), TEXT("koh_tao"), TEXT("koh_samui_jurassic"), TEXT("tokyo"), TEXT("london") };
		return Left.Contains(World);
	}
}

AApeGameMode::AApeGameMode()
{
	PrimaryActorTick.bCanEverTick = true;
	DefaultPawnClass = AApeCharacter::StaticClass();
	HUDClass = AApeHUD::StaticClass();
}

AActor* AApeGameMode::ChoosePlayerStart_Implementation(AController* Player)
{
	return StartSpot ? StartSpot.Get() : Super::ChoosePlayerStart_Implementation(Player);
}

void AApeGameMode::SpawnEnvironment()
{
	UWorld* W = GetWorld();
	FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;

	Sun = W->SpawnActor<ADirectionalLight>(ADirectionalLight::StaticClass(), FTransform::Identity, P);
	if (Sun)
	{
		Sun->SetMobility(EComponentMobility::Movable);
		UDirectionalLightComponent* L = Cast<UDirectionalLightComponent>(Sun->GetLightComponent());
		L->SetIntensity(9.f);
		L->SetAtmosphereSunLight(true);
		L->SetDynamicShadowDistanceMovableLight(9000.f);
		L->SetDynamicShadowCascades(3);
	}
	W->SpawnActor<ASkyAtmosphere>(ASkyAtmosphere::StaticClass(), FTransform::Identity, P);
	if (ASkyLight* SL = W->SpawnActor<ASkyLight>(ASkyLight::StaticClass(), FTransform::Identity, P))
	{
		USkyLightComponent* C = SL->GetLightComponent();
		C->SetMobility(EComponentMobility::Movable);
		C->bRealTimeCapture = true;
		C->SetIntensity(1.f);
		C->RecaptureSky();
	}
	if (AExponentialHeightFog* Fog = W->SpawnActor<AExponentialHeightFog>(AExponentialHeightFog::StaticClass(), FTransform::Identity, P))
	{
		UExponentialHeightFogComponent* F = Fog->GetComponent();
		F->SetFogDensity(0.012f);
		F->SetFogHeightFalloff(0.25f);
		F->SetVolumetricFog(true);
		F->SetFogInscatteringColor(FLinearColor(0.55f, 0.6f, 0.7f));
	}
	if (APostProcessVolume* PPV = W->SpawnActor<APostProcessVolume>(APostProcessVolume::StaticClass(), FTransform::Identity, P))
	{
		PPV->bUnbound = true;
		FPostProcessSettings& S = PPV->Settings;
		S.bOverride_AutoExposureMinBrightness = true; S.AutoExposureMinBrightness = 0.6f;
		S.bOverride_AutoExposureMaxBrightness = true; S.AutoExposureMaxBrightness = 2.f;
		S.bOverride_BloomIntensity = true; S.BloomIntensity = 0.45f;
		S.bOverride_VignetteIntensity = true; S.VignetteIntensity = 0.25f;
		S.bOverride_ColorSaturation = true; S.ColorSaturation = FVector4(1.08f, 1.06f, 1.f, 1.f); /* warm, a touch saturated */
	}
}

void AApeGameMode::UpdateSun()
{
	if (!Sun) return;
	const float T = GetTimeOfDay();
	const float Elev = (T - 360.f) / 720.f * 180.f; /* 0 at 06:00, 90 at noon, 180 at 18:00 */
	Sun->SetActorRotation(FRotator(-Elev, 35.f, 0.f));
	Sun->GetLightComponent()->SetIntensity((Elev > -8.f && Elev < 188.f) ? 9.f : 0.05f); /* moonlight at night */
}

float AApeGameMode::GetTimeOfDay() const
{
	const UApeNPCSimSubsystem* Sim = GetWorld() ? GetWorld()->GetSubsystem<UApeNPCSimSubsystem>() : nullptr;
	return Sim ? Sim->GetTimeOfDay() : StartTimeMinutes;
}

void AApeGameMode::StartPlay()
{
	UWorld* W = GetWorld();
	SpawnEnvironment();

	FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	Blockout = W->SpawnActor<AApeWorldBlockoutActor>(AApeWorldBlockoutActor::StaticClass(), FTransform::Identity, P);
	Blockout->WorldId = WorldId;
	Blockout->FocusPlace = StartPlace;
	Blockout->DistrictRadiusM = DistrictRadiusM;
	Blockout->Rebuild();

	FTransform Spawn(FVector(0, 0, 200));
	if (!Blockout->GetSpawnTransform(StartPlace, Spawn)) Blockout->GetSpawnTransform(TEXT("default"), Spawn);
	/* Step 4 m out of the door, facing the street. */
	Spawn.AddToTranslation(Spawn.GetRotation().GetForwardVector() * 400.f);
	StartSpot = W->SpawnActor<ATargetPoint>(ATargetPoint::StaticClass(), Spawn, P);

	const FApeWorldData& Data = Blockout->GetWorldData();
	Traffic = W->SpawnActor<AApeTrafficActor>(AApeTrafficActor::StaticClass(), FTransform::Identity, P);
	Traffic->bDriveOnLeft = DrivesOnLeft(WorldId);
	Traffic->Build(Data, TrafficCars);

	if (UApeNPCSimSubsystem* Sim = W->GetSubsystem<UApeNPCSimSubsystem>())
	{
		Sim->OnTierChanged.AddDynamic(this, &AApeGameMode::OnResidentTier);
		Sim->SetTimeOfDay(StartTimeMinutes);
		Sim->SetFocus(Spawn.GetLocation());
		Sim->Populate(Data, GenericResidents);
	}
	SpawnVehicles(Spawn);
	UpdateSun();

	Super::StartPlay();

	/* Players that logged in before the district existed get moved to the start spot. */
	for (FConstPlayerControllerIterator It = W->GetPlayerControllerIterator(); It; ++It)
	{
		if (APawn* Pawn = It->Get() ? It->Get()->GetPawn() : nullptr) Pawn->TeleportTo(Spawn.GetLocation(), Spawn.Rotator());
		if (It->Get()) It->Get()->SetControlRotation(Spawn.Rotator());
	}
	UE_LOG(LogApeGame, Log, TEXT("Apeverse Desktop: %s around '%s' (%.0f m), %d residents, %d traffic cars"),
		*WorldId.ToString(), *StartPlace.ToString(), DistrictRadiusM, GenericResidents, TrafficCars);
}

void AApeGameMode::SpawnVehicles(const FTransform& Near)
{
	UClass* ChaosClass = ChaosCarClass.IsValid() ? ChaosCarClass.TryLoadClass<APawn>() : nullptr;
	if (!ChaosClass) UE_LOG(LogApeGame, Log, TEXT("No ChaosCarClass configured: using the asset-free arcade car (see BUILD_INSTRUCTIONS.md step 6)."));
	const UApeSharedContentSubsystem* Shared = GetGameInstance()->GetSubsystem<UApeSharedContentSubsystem>();
	const FApeVehicleKind* Kind = Shared ? Shared->GetVehicleKinds().Find(TEXT("car")) : nullptr;

	const FVector Right = Near.GetRotation().GetRightVector(), Fwd = Near.GetRotation().GetForwardVector();
	for (int32 i = 0; i < ParkedCars; ++i)
	{
		const FVector Loc = Near.GetLocation() + Fwd * 500.f + Right * (i * 650.f - 650.f) + FVector(0, 0, 80);
		const FRotator Rot(0.f, Near.Rotator().Yaw + 90.f, 0.f);
		FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AdjustIfPossibleButAlwaysSpawn;
		APawn* Car = nullptr;
		if (ChaosClass) Car = GetWorld()->SpawnActor<APawn>(ChaosClass, Loc, Rot, P);
		if (!Car)
		{
			AApeArcadeCar* A = GetWorld()->SpawnActor<AApeArcadeCar>(AApeArcadeCar::StaticClass(), Loc, Rot, P);
			if (A && Kind) A->TuneFromKind(Kind->TopSpeed, Kind->Accel, Kind->Brake, Kind->Turn);
			if (A) A->Paint = i == 0 ? FLinearColor(0.95f, 0.35f, 0.6f) : (i == 1 ? FLinearColor(0.1f, 0.35f, 0.8f) : FLinearColor(0.95f, 0.85f, 0.2f));
			Car = A;
		}
		if (Car) Vehicles.Add(Car);
	}
}

APawn* AApeGameMode::FindNearestVehicle(const FVector& Where, float MaxDistCm) const
{
	APawn* Best = nullptr; float BestD = MaxDistCm;
	for (APawn* V : Vehicles)
	{
		if (!V || V->GetController()) continue;
		const float D = FVector::Dist(V->GetActorLocation(), Where);
		if (D < BestD) { BestD = D; Best = V; }
	}
	return Best;
}

bool AApeGameMode::TryEnterNearestVehicle(APawn* Walker)
{
	APawn* Car = Walker ? FindNearestVehicle(Walker->GetActorLocation(), 400.f) : nullptr;
	AController* C = Walker ? Walker->GetController() : nullptr;
	if (!Car || !C) return false;
	ParkedWalker = Walker;
	Walker->SetActorHiddenInGame(true);
	Walker->SetActorEnableCollision(false);
	C->Possess(Car);
	return true;
}

void AApeGameMode::ExitVehicle(APawn* Vehicle)
{
	AController* C = Vehicle ? Vehicle->GetController() : nullptr;
	if (!C || !ParkedWalker) return;
	const FVector Out = Vehicle->GetActorLocation() + Vehicle->GetActorRightVector() * -220.f + FVector(0, 0, 100);
	ParkedWalker->TeleportTo(Out, FRotator(0.f, Vehicle->GetActorRotation().Yaw, 0.f));
	ParkedWalker->SetActorHiddenInGame(false);
	ParkedWalker->SetActorEnableCollision(true);
	C->Possess(ParkedWalker);
	ParkedWalker = nullptr;
}

void AApeGameMode::OnResidentTier(int32 Index)
{
	UApeNPCSimSubsystem* Sim = GetWorld()->GetSubsystem<UApeNPCSimSubsystem>();
	if (!Sim || !Sim->GetResidents().IsValidIndex(Index)) return;
	const FApeResident& R = Sim->GetResidents()[Index];
	if (R.Tier == EApeSimTier::Full && !NpcActors.Contains(Index))
	{
		FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
		AApeNpcActor* A = GetWorld()->SpawnActor<AApeNpcActor>(AApeNpcActor::StaticClass(), R.Location, FRotator::ZeroRotator, P);
		if (!A) return;
		FString Name = TEXT("Resident");
		FLinearColor Col = FLinearColor::MakeFromHSV8(static_cast<uint8>((Index * 47) % 255), 120, 200);
		FApeNpcDef Def;
		if (!R.NpcId.IsNone() && GetGameInstance()->GetSubsystem<UApeSharedContentSubsystem>()->FindNpc(R.NpcId, Def)) { Name = Def.Name; Col = Def.Color; }
		A->Bind(Index, R.NpcId, Name, Col);
		NpcActors.Add(Index, A);
	}
	else if (R.Tier != EApeSimTier::Full)
	{
		TObjectPtr<AApeNpcActor> A;
		if (NpcActors.RemoveAndCopyValue(Index, A) && A) A->Destroy();
	}
}

void AApeGameMode::Tick(float Dt)
{
	Super::Tick(Dt);
	const float Before = GetTimeOfDay();
	if (UApeNPCSimSubsystem* Sim = GetWorld()->GetSubsystem<UApeNPCSimSubsystem>())
	{
		if (APlayerController* PC = GetWorld()->GetFirstPlayerController())
		{
			if (const APawn* Pawn = PC->GetPawn()) Sim->SetFocus(Pawn->GetActorLocation());
		}
	}
	UpdateSun();
	/* Midnight: the economy's day tick (rent, business takings). */
	if (GetTimeOfDay() < Before)
	{
		if (UApeEconomySubsystem* Eco = GetGameInstance()->GetSubsystem<UApeEconomySubsystem>()) Eco->AdvanceDay();
	}
}

/* ---------------- HUD ---------------- */

void AApeHUD::DrawHUD()
{
	Super::DrawHUD();
	if (!Canvas) return;
	const float Dt = GetWorld()->GetDeltaSeconds();
	if (Dt > 0.f) SmoothedFps = SmoothedFps <= 0.f ? 1.f / Dt : FMath::Lerp(SmoothedFps, 1.f / Dt, 0.05f);

	const AApeGameMode* GM = GetWorld()->GetAuthGameMode<AApeGameMode>();
	const UApeEconomySubsystem* Eco = GetGameInstance()->GetSubsystem<UApeEconomySubsystem>();
	const UApeGraphicsPresets* Gfx = GetGameInstance()->GetSubsystem<UApeGraphicsPresets>();
	const float T = GM ? GM->GetTimeOfDay() : 0.f;
	const int32 HH = static_cast<int32>(T) / 60, MM = static_cast<int32>(T) % 60;

	FString Speed;
	if (const AApeArcadeCar* A = Cast<AApeArcadeCar>(GetOwningPawn())) Speed = FString::Printf(TEXT("   %3.0f km/h"), A->GetSpeedKmh());
	if (const AApeChaosCar* C = Cast<AApeChaosCar>(GetOwningPawn())) Speed = FString::Printf(TEXT("   %3.0f km/h"), C->GetSpeedKmh());

	UFont* Font = GEngine->GetMediumFont();
	const FString Top = FString::Printf(TEXT("Day %d  %02d:%02d   %d credits   Preset: %s (F5)   %.0f FPS (%s)%s"),
		Eco ? Eco->GetDay() : 1, HH, MM, Eco ? Eco->GetMoney() : 0, Gfx ? *UApeGraphicsPresets::PresetName(Gfx->GetPreset()) : TEXT("?"),
		SmoothedFps, *FPlatformMisc::GetPrimaryGPUBrand(), *Speed);
	DrawText(Top, FLinearColor(1.f, 0.95f, 0.8f), 24.f, 20.f, Font, 1.f);

	if (const AApeCharacter* Ape = Cast<AApeCharacter>(GetOwningPawn()))
	{
		if (!Ape->Prompt.IsEmpty()) DrawText(Ape->Prompt, FLinearColor(1.f, 0.85f, 0.3f), Canvas->ClipX * 0.5f - 80.f, Canvas->ClipY * 0.62f, Font, 1.2f);
		if (!Ape->LastLine.IsEmpty()) DrawText(Ape->LastLine, FLinearColor::White, 40.f, Canvas->ClipY - 90.f, Font, 1.f);
	}
	else if (!Speed.IsEmpty())
	{
		DrawText(TEXT("W/S throttle-brake  A/D steer  Space handbrake  F exit"), FLinearColor(0.8f, 0.8f, 0.8f), 40.f, Canvas->ClipY - 60.f, Font, 1.f);
	}
}
