#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ApeSharedTypes.h"
#include "ApeWorldBlockoutActor.generated.h"

class UHierarchicalInstancedStaticMeshComponent;
class UStaticMesh;
class UMaterialInterface;

/**
 * Builds a playable block-out of a browser world from shared/export/worlds/<id>.json:
 * ground, streets, every building footprint at its measured roof height and colour (instanced
 * cubes with collision), and floating labels on the landmarks. Engine basic shapes only, so it
 * works on a fresh project with no art; final art replaces it district by district.
 */
UCLASS()
class APEVERSEWORLDDATA_API AApeWorldBlockoutActor : public AActor
{
	GENERATED_BODY()

public:
	AApeWorldBlockoutActor();

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse")
	FName WorldId = TEXT("chiang_mai");

	/** Only build blocks within this radius (m, browser units) of FocusPlace. 0 = whole world. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse")
	float DistrictRadiusM = 0.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse")
	FName FocusPlace = TEXT("hostel");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Apeverse")
	bool bShowLabels = true;

	/** Rebuild from the shared JSON (also runs on BeginPlay). */
	UFUNCTION(BlueprintCallable, CallInEditor, Category = "Apeverse")
	void Rebuild();

	UFUNCTION(BlueprintCallable, Category = "Apeverse")
	const FApeWorldData& GetWorldData() const { return World; }

	/** Arrival (or place) to spawn the player at; falls back to the first arrival. */
	UFUNCTION(BlueprintCallable, Category = "Apeverse")
	bool GetSpawnTransform(FName Preferred, FTransform& Out) const;

protected:
	virtual void BeginPlay() override;

private:
	UHierarchicalInstancedStaticMeshComponent* GetBucket(const FLinearColor& Color);
	void Clear();

	UPROPERTY(VisibleAnywhere) TObjectPtr<USceneComponent> Root;
	UPROPERTY(Transient) TArray<TObjectPtr<UActorComponent>> Built;
	UPROPERTY(Transient) TMap<uint32, TObjectPtr<UHierarchicalInstancedStaticMeshComponent>> Buckets;
	UPROPERTY(Transient) TObjectPtr<UStaticMesh> CubeMesh;
	UPROPERTY(Transient) TObjectPtr<UMaterialInterface> BaseMaterial;

	FApeWorldData World;
};
