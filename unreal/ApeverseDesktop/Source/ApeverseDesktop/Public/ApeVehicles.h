#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "WheeledVehiclePawn.h"
#include "ChaosVehicleWheel.h"
#include "InputActionValue.h"
#include "ApeVehicles.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UBoxComponent;
class UStaticMeshComponent;
class UInputAction;
class UInputMappingContext;

/** Shared driving controls: W/S or triggers throttle/brake, A/D or stick steer, Space handbrake, F exit. */
UCLASS()
class APEVERSEDESKTOP_API UApeDriveInput : public UObject
{
	GENERATED_BODY()
public:
	void Build();
	UPROPERTY() TObjectPtr<UInputMappingContext> Mapping;
	UPROPERTY() TObjectPtr<UInputAction> Throttle;
	UPROPERTY() TObjectPtr<UInputAction> Brake;
	UPROPERTY() TObjectPtr<UInputAction> Steer;
	UPROPERTY() TObjectPtr<UInputAction> Handbrake;
	UPROPERTY() TObjectPtr<UInputAction> Exit;
	UPROPERTY() TObjectPtr<UInputAction> Look;
};

/* ---------------- Chaos wheeled vehicle (Milestone B target) ---------------- */

UCLASS()
class APEVERSEDESKTOP_API UApeFrontWheel : public UChaosVehicleWheel
{
	GENERATED_BODY()
public:
	UApeFrontWheel();
};

UCLASS()
class APEVERSEDESKTOP_API UApeRearWheel : public UChaosVehicleWheel
{
	GENERATED_BODY()
public:
	UApeRearWheel();
};

/**
 * Chaos physics car. Needs a vehicle skeletal mesh with wheel bones + physics asset: create a
 * Blueprint child (BP_ApeCar), set the mesh from Epic's free Vehicle template (SportsCar) and point
 * [/Script/ApeverseDesktop.ApeGameMode] ChaosCarClass at it (BUILD_INSTRUCTIONS.md, step 6).
 * Wheel bone names default to the template's.
 */
UCLASS()
class APEVERSEDESKTOP_API AApeChaosCar : public AWheeledVehiclePawn
{
	GENERATED_BODY()
public:
	AApeChaosCar();
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<USpringArmComponent> CameraBoom;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<UCameraComponent> Camera;
	float GetSpeedKmh() const;

protected:
	virtual void SetupPlayerInputComponent(UInputComponent* In) override;
	virtual void NotifyControllerChanged() override;
	void OnThrottle(const FInputActionValue& V);
	void OnBrake(const FInputActionValue& V);
	void OnSteer(const FInputActionValue& V);
	void OnHandbrake(const FInputActionValue& V);
	void OnLook(const FInputActionValue& V);
	void OnExit();

private:
	UPROPERTY(Transient) TObjectPtr<UApeDriveInput> Controls;
};

/* ---------------- Arcade car (no assets needed) ---------------- */

/**
 * Asset-free fallback so driving works on a fresh project: a box body with kinematic arcade
 * handling tuned from the browser's "car" vehicle kind (top speed, acceleration, braking, turning),
 * sweeping against the block-out and following the ground. Replaced by AApeChaosCar once a vehicle
 * mesh is imported.
 */
UCLASS()
class APEVERSEDESKTOP_API AApeArcadeCar : public APawn
{
	GENERATED_BODY()
public:
	AApeArcadeCar();
	UPROPERTY(VisibleAnywhere) TObjectPtr<UBoxComponent> Box;
	UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Body;
	UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Cabin;
	UPROPERTY(VisibleAnywhere) TObjectPtr<USpringArmComponent> CameraBoom;
	UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> Camera;

	/** cm/s, cm/s^2, deg/s at low speed. Overwritten from catalog/economy.json vehicles["car"]. */
	UPROPERTY(EditAnywhere, Category = "Apeverse") float TopSpeed = 2200.f;
	UPROPERTY(EditAnywhere, Category = "Apeverse") float Accel = 700.f;
	UPROPERTY(EditAnywhere, Category = "Apeverse") float BrakeDecel = 1600.f;
	UPROPERTY(EditAnywhere, Category = "Apeverse") float TurnRate = 80.f;
	UPROPERTY(EditAnywhere, Category = "Apeverse") FLinearColor Paint = FLinearColor(0.85f, 0.2f, 0.45f);

	void TuneFromKind(float TopMs, float AccMs2, float BrakeMs2, float Turn);
	float GetSpeedKmh() const { return FMath::Abs(Speed) * 0.036f; }

	virtual void Tick(float Dt) override;
protected:
	virtual void BeginPlay() override;
	virtual void SetupPlayerInputComponent(UInputComponent* In) override;
	virtual void NotifyControllerChanged() override;
	void OnThrottle(const FInputActionValue& V) { ThrottleIn = V.Get<float>(); }
	void OnBrake(const FInputActionValue& V) { BrakeIn = V.Get<float>(); }
	void OnSteer(const FInputActionValue& V) { SteerIn = V.Get<float>(); }
	void OnHandbrake(const FInputActionValue& V) { bHandbrake = V.Get<bool>(); }
	void OnLook(const FInputActionValue& V);
	void OnExit();

private:
	UPROPERTY(Transient) TObjectPtr<UApeDriveInput> Controls;
	float Speed = 0.f, ThrottleIn = 0.f, BrakeIn = 0.f, SteerIn = 0.f;
	bool bHandbrake = false;
};
