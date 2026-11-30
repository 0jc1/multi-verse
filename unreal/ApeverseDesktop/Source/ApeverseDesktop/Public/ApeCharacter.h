#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "InputActionValue.h"
#include "ApeCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UInputAction;
class UInputMappingContext;
class UStaticMeshComponent;

/**
 * Third-person player. Until the skinned ape (Milestone C) exists, the body is assembled from
 * engine basic shapes in the browser game's fur/shirt colours, so the project runs with no art.
 * Controls: WASD/left stick move, mouse/right stick look, Shift run, Space jump, E talk/interact,
 * F enter/exit vehicle, F5 cycle graphics preset (Laptop/Medium/High/Ultra/Cinematic).
 */
UCLASS()
class APEVERSEDESKTOP_API AApeCharacter : public ACharacter
{
	GENERATED_BODY()
public:
	AApeCharacter();

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<USpringArmComponent> CameraBoom;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<UCameraComponent> FollowCamera;

	UPROPERTY(EditAnywhere, Category = "Apeverse") float WalkSpeed = 260.f;   /* the browser's 2.6 m/s */
	UPROPERTY(EditAnywhere, Category = "Apeverse") float RunSpeed = 620.f;
	UPROPERTY(EditAnywhere, Category = "Apeverse") FLinearColor FurColor = FLinearColor(0.42f, 0.29f, 0.23f);
	UPROPERTY(EditAnywhere, Category = "Apeverse") FLinearColor ShirtColor = FLinearColor(0.09f, 0.09f, 0.1f);

	/** Last thing said by an NPC (the HUD shows it). */
	UPROPERTY(BlueprintReadOnly) FString LastLine;
	UPROPERTY(BlueprintReadOnly) FString Prompt;

protected:
	virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;
	virtual void NotifyControllerChanged() override;
	virtual void Tick(float DeltaSeconds) override;
	virtual void BeginPlay() override;

	void OnMove(const FInputActionValue& V);
	void OnLook(const FInputActionValue& V);
	void OnRunStart();
	void OnRunStop();
	void OnInteract();
	void OnVehicle();
	void OnPreset();

private:
	void EnsureInput();
	UStaticMeshComponent* AddPart(const TCHAR* Name, const TCHAR* MeshPath, const FVector& Loc, const FVector& Scale, const FLinearColor& Color);

	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> BodyParts;
	TArray<FLinearColor> BodyColors;
	UPROPERTY(Transient) TObjectPtr<UInputMappingContext> Mapping;
	UPROPERTY(Transient) TObjectPtr<UInputAction> MoveAction;
	UPROPERTY(Transient) TObjectPtr<UInputAction> LookAction;
	UPROPERTY(Transient) TObjectPtr<UInputAction> JumpAction;
	UPROPERTY(Transient) TObjectPtr<UInputAction> RunAction;
	UPROPERTY(Transient) TObjectPtr<UInputAction> InteractAction;
	UPROPERTY(Transient) TObjectPtr<UInputAction> VehicleAction;
	UPROPERTY(Transient) TObjectPtr<UInputAction> PresetAction;
	int32 LineCursor = 0;
};
