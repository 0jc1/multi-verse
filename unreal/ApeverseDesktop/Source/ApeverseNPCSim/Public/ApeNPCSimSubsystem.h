#pragma once

#include "CoreMinimal.h"
#include "Subsystems/WorldSubsystem.h"
#include "ApeSharedTypes.h"
#include "ApeNPCSimSubsystem.generated.h"

UENUM(BlueprintType)
enum class EApeActivity : uint8 { Sleep, Commute, Work, Eat, Socialise, Wander, Perform };

/** Simulation detail by distance to the player (the "living world" LOD). */
UENUM(BlueprintType)
enum class EApeSimTier : uint8
{
	Full,        /* < FullRadius: a visible actor, animation, dialogue, avoidance */
	Near,        /* < NearRadius: position moves along its route, no actor */
	Statistical  /* beyond: only schedule and needs advance, position snaps on promotion */
};

USTRUCT(BlueprintType)
struct APEVERSENPCSIM_API FApeResident
{
	GENERATED_BODY()
	UPROPERTY(BlueprintReadOnly) int32 Index = 0;
	/** Named NPC from the shared catalogue, or None for a generic resident. */
	UPROPERTY(BlueprintReadOnly) FName NpcId;
	UPROPERTY(BlueprintReadOnly) FVector Home = FVector::ZeroVector;
	UPROPERTY(BlueprintReadOnly) FVector WorkPlace = FVector::ZeroVector;
	UPROPERTY(BlueprintReadOnly) FVector LeisurePlace = FVector::ZeroVector;
	UPROPERTY(BlueprintReadOnly) FVector Location = FVector::ZeroVector;
	UPROPERTY(BlueprintReadOnly) FVector Target = FVector::ZeroVector;
	UPROPERTY(BlueprintReadOnly) EApeActivity Activity = EApeActivity::Wander;
	UPROPERTY(BlueprintReadOnly) EApeSimTier Tier = EApeSimTier::Statistical;
	/** Needs 0..1 (1 = satisfied). */
	UPROPERTY(BlueprintReadOnly) float Hunger = 1.f;
	UPROPERTY(BlueprintReadOnly) float Energy = 1.f;
	UPROPERTY(BlueprintReadOnly) float Social = 1.f;
	UPROPERTY(BlueprintReadOnly) float WalkSpeedCm = 130.f;
	/** Shift start/end in minutes of day. */
	UPROPERTY(BlueprintReadOnly) int32 WorkStart = 540;
	UPROPERTY(BlueprintReadOnly) int32 WorkEnd = 1020;
	/** Bound actor while in the Full tier. */
	TWeakObjectPtr<AActor> Actor;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FApeResidentTierChanged, int32, ResidentIndex);

/**
 * Data-oriented NPC simulation: residents live in one array and are ticked in tiers, so a district
 * can hold hundreds of schedules while only the nearest few dozen are actors. Named NPCs come from
 * the shared world file's spawns; generic residents fill the remaining homes and workplaces.
 * OnTierChanged lets the game spawn or despawn the visible actor (ApeverseDesktop does this).
 */
UCLASS()
class APEVERSENPCSIM_API UApeNPCSimSubsystem : public UTickableWorldSubsystem
{
	GENERATED_BODY()
public:
	virtual void Tick(float DeltaTime) override;
	virtual TStatId GetStatId() const override { RETURN_QUICK_DECLARE_CYCLE_STAT(UApeNPCSimSubsystem, STATGROUP_Tickables); }

	/** Populates residents from a world file. Population = named NPCs + GenericCount. */
	UFUNCTION(BlueprintCallable, Category = "Apeverse|NPC") void Populate(const FApeWorldData& World, int32 GenericCount, int32 Seed = 7);

	UFUNCTION(BlueprintCallable, Category = "Apeverse|NPC") void SetFocus(const FVector& PlayerLocation) { Focus = PlayerLocation; }
	UFUNCTION(BlueprintCallable, Category = "Apeverse|NPC") void SetTimeOfDay(float Minutes) { TimeOfDay = FMath::Fmod(Minutes, 1440.f); }
	UFUNCTION(BlueprintCallable, Category = "Apeverse|NPC") float GetTimeOfDay() const { return TimeOfDay; }

	UPROPERTY(BlueprintAssignable) FApeResidentTierChanged OnTierChanged;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|NPC") float FullRadiusCm = 6000.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|NPC") float NearRadiusCm = 25000.f;
	/** Game minutes per real second (the browser runs 1 game minute per real second). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|NPC") float TimeScale = 1.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|NPC") int32 MaxFullActors = 40;

	TArray<FApeResident>& GetResidents() { return Residents; }
	int32 CountInTier(EApeSimTier T) const;

private:
	EApeActivity ChooseActivity(const FApeResident& R) const;
	FVector TargetFor(const FApeResident& R, EApeActivity A) const;

	TArray<FApeResident> Residents;
	TArray<FVector> Venues;
	FVector Focus = FVector::ZeroVector;
	float TimeOfDay = 600.f;
	float TierTimer = 0.f;
	float StatTimer = 0.f;
};
