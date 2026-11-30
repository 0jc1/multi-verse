#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "ApeGameMode.generated.h"

class AApeWorldBlockoutActor;
class AApeTrafficActor;
class AApeNpcActor;
class ADirectionalLight;

/**
 * Boots a playable district on ANY map (even the engine's empty Entry map): sky and sun, the
 * block-out of the configured browser world, ambient traffic, simulated residents with visible
 * actors near the player, parked cars, and the player at the district's focus landmark.
 * Everything is configurable in Config/DefaultGame.ini under [/Script/ApeverseDesktop.ApeGameMode].
 */
UCLASS(Config = Game)
class APEVERSEDESKTOP_API AApeGameMode : public AGameModeBase
{
	GENERATED_BODY()
public:
	AApeGameMode();

	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") FName WorldId = TEXT("chiang_mai");
	/** Spawn the player here (a place id from worlds/<id>.json, e.g. hostel = Giant Hostel). */
	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") FName StartPlace = TEXT("hostel");
	/** Metres around StartPlace to build; 0 = whole world. */
	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") float DistrictRadiusM = 320.f;
	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") int32 GenericResidents = 120;
	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") int32 TrafficCars = 24;
	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") int32 ParkedCars = 3;
	/** Blueprint child of AApeChaosCar with a vehicle mesh; empty -> the asset-free arcade car. */
	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") FSoftClassPath ChaosCarClass;
	/** Start time of day in minutes (1080 = 18:00, golden hour on Moon Muang Road). */
	UPROPERTY(Config, EditAnywhere, Category = "Apeverse") float StartTimeMinutes = 1050.f;

	virtual void StartPlay() override;
	virtual void Tick(float DeltaSeconds) override;
	virtual AActor* ChoosePlayerStart_Implementation(AController* Player) override;

	APawn* FindNearestVehicle(const FVector& Where, float MaxDistCm) const;
	bool TryEnterNearestVehicle(APawn* Walker);
	void ExitVehicle(APawn* Vehicle);

	UFUNCTION(BlueprintCallable) float GetTimeOfDay() const;
	UFUNCTION(BlueprintCallable) AApeWorldBlockoutActor* GetBlockout() const { return Blockout; }

private:
	void SpawnEnvironment();
	void SpawnVehicles(const FTransform& Near);
	UFUNCTION() void OnResidentTier(int32 ResidentIndex);
	void UpdateSun();

	UPROPERTY(Transient) TObjectPtr<AApeWorldBlockoutActor> Blockout;
	UPROPERTY(Transient) TObjectPtr<AApeTrafficActor> Traffic;
	UPROPERTY(Transient) TObjectPtr<ADirectionalLight> Sun;
	UPROPERTY(Transient) TObjectPtr<AActor> StartSpot;
	UPROPERTY(Transient) TArray<TObjectPtr<APawn>> Vehicles;
	UPROPERTY(Transient) TMap<int32, TObjectPtr<AApeNpcActor>> NpcActors;
	UPROPERTY(Transient) TObjectPtr<APawn> ParkedWalker;
};

/** Minimal text HUD: time, money, preset, FPS (labelled with the machine), speed, prompts, dialogue. */
UCLASS()
class APEVERSEDESKTOP_API AApeHUD : public AHUD
{
	GENERATED_BODY()
public:
	virtual void DrawHUD() override;
private:
	float SmoothedFps = 0.f;
};
