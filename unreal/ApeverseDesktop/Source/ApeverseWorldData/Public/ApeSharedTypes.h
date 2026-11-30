#pragma once

#include "CoreMinimal.h"
#include "ApeSharedTypes.generated.h"

/** Bilingual text as exported ({en, es}). */
USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeText
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString En;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Es;
	FString Get(bool bSpanish) const { return (bSpanish && !Es.IsEmpty()) ? Es : En; }
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApePlace
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Id;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FApeText Name;
	/** Unreal-space location (cm) and yaw (deg), already converted. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector Location = FVector::ZeroVector;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Yaw = 0.f;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeBlock
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FBox Bounds = FBox(ForceInit);
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FLinearColor Color = FLinearColor(0.8f, 0.8f, 0.8f);
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bMeasured = false;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeRoad
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector Start = FVector::ZeroVector;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector End = FVector::ZeroVector;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float WidthCm = 600.f;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeNpcSpawn
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName NpcId;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector Location = FVector::ZeroVector;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeInteractable
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector Location = FVector::ZeroVector;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float RadiusCm = 150.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Label;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName NpcId;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Venue;
};

/** One world file (shared/export/worlds/<id>.json) in Unreal units. */
USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeWorldData
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName WorldId;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Name;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FApePlace> Places;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TMap<FName, FApePlace> Arrivals;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FBox> ColliderBoxes;
	/** X, Y = centre (cm), Z = radius (cm). */
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FVector> ColliderCircles;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FApeRoad> Roads;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FApeBlock> Blockout;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FApeNpcSpawn> NpcSpawns;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FApeInteractable> Interactables;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FName> MissionIds;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FName> HomeIds;
	/** Ground heights: origin (browser x,z m), step (m), row-major heights (m). */
	UPROPERTY() FVector2D SurfaceOrigin = FVector2D::ZeroVector;
	UPROPERTY() float SurfaceStep = 0.f;
	UPROPERTY() int32 SurfaceCols = 0;
	UPROPERTY() TArray<float> SurfaceHeights;

	const FApePlace* FindPlace(FName Id) const { return Places.FindByPredicate([Id](const FApePlace& P) { return P.Id == Id; }); }
	/** Bilinear ground height in cm at a UE location (0 outside the grid). */
	float GroundHeightCm(const FVector& UELocation) const;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeNpcDef
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Id;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Name;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FApeText Title;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Persona;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FLinearColor Color = FLinearColor::White;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FApeText> Greetings;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FApeText> Barks;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeMissionDef
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Id;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName WorldId;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Giver;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Category;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FApeText Title;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FApeText Blurb;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bRepeatable = false;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 StageCount = 0;
	/** -1 = computed at run time ("dynamic" in the export). */
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 RewardMoney = 0;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeVehicleKind
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Id;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FApeText Name;
	/** Browser values are m/s; kept as-is. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float TopSpeed = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Accel = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Brake = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Turn = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Engine;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeHomeDef
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Id;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName WorldId;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FApeText Name;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Category;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 Rent = 0;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 RentDays = 7;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 Price = 0;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bStarter = false;
};

USTRUCT(BlueprintType)
struct APEVERSEWORLDDATA_API FApeItemDef
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Id;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FApeText Name;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FName Category;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 Price = 0;
};
