#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ApeNpcActor.generated.h"

class UStaticMeshComponent;
class UTextRenderComponent;

/**
 * Visible body of a resident in the Full simulation tier (UApeNPCSimSubsystem). It walks toward the
 * resident's target, follows the ground with a line trace and writes its position back to the sim.
 * Placeholder body from basic shapes until the crowd characters arrive (Milestone C).
 */
UCLASS()
class APEVERSEDESKTOP_API AApeNpcActor : public AActor
{
	GENERATED_BODY()
public:
	AApeNpcActor();

	void Bind(int32 InResidentIndex, FName InNpcId, const FString& InName, const FLinearColor& Color);
	void FaceTowards(const FVector& Point);

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) FName NpcId;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) FString DisplayName;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) int32 ResidentIndex = INDEX_NONE;

	virtual void Tick(float DeltaSeconds) override;

private:
	UPROPERTY(VisibleAnywhere) TObjectPtr<USceneComponent> Root;
	UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Body;
	UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Head;
	UPROPERTY(VisibleAnywhere) TObjectPtr<UTextRenderComponent> Label;
	float TalkHold = 0.f;
};
