#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ApeSharedTypes.h"
#include "ApeTrafficActor.generated.h"

class UInstancedStaticMeshComponent;

/** Directed lane along one road segment (right-hand traffic, offset from the centre line). */
USTRUCT()
struct FApeLane
{
	GENERATED_BODY()
	FVector A = FVector::ZeroVector;
	FVector B = FVector::ZeroVector;
	float Length = 0.f;
	TArray<int32> Next; /* lanes starting where this one ends */
};

USTRUCT()
struct FApeAmbientCar
{
	GENERATED_BODY()
	int32 Lane = 0;
	float S = 0.f;          /* distance along lane, cm */
	float Speed = 0.f;      /* cm/s */
	float Cruise = 1100.f;  /* cm/s (~40 km/h) */
	int32 Variant = 0;
};

/**
 * Ambient traffic built from the shared road segments: a lane graph (two directions per road,
 * joined where segment ends meet), cars as kinematic agents with car-following (gap keeping)
 * and junction choice, drawn as instanced meshes. Cheap enough for the Iris Xe laptop; cars near
 * the player can later be promoted to Chaos vehicles for collisions.
 */
UCLASS()
class APEVERSETRAFFIC_API AApeTrafficActor : public AActor
{
	GENERATED_BODY()
public:
	AApeTrafficActor();

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Traffic") void Build(const FApeWorldData& World, int32 CarCount, int32 Seed = 11);

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|Traffic") float LaneOffsetCm = 180.f;
	/** Thailand, the UK and Japan drive on the left (Chiang Mai sets this). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|Traffic") bool bDriveOnLeft = false;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|Traffic") float MinGapCm = 900.f;
	/** Joins segment ends closer than this into one junction. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse|Traffic") float JunctionSnapCm = 600.f;

	int32 NumLanes() const { return Lanes.Num(); }
	int32 NumCars() const { return Cars.Num(); }

	virtual void Tick(float DeltaSeconds) override;

private:
	UPROPERTY(VisibleAnywhere) TObjectPtr<USceneComponent> Root;
	UPROPERTY(VisibleAnywhere) TObjectPtr<UInstancedStaticMeshComponent> Bodies;
	TArray<FApeLane> Lanes;
	TArray<FApeAmbientCar> Cars;
	FRandomStream Rng;
};
