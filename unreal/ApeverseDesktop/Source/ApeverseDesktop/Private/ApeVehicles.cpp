#include "ApeVehicles.h"
#include "ApeInput.h"
#include "ApeGameMode.h"
#include "ChaosWheeledVehicleMovementComponent.h"
#include "Camera/CameraComponent.h"
#include "Components/BoxComponent.h"
#include "Components/StaticMeshComponent.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "Engine/LocalPlayer.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpringArmComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

/* ---------------- controls ---------------- */

void UApeDriveInput::Build()
{
	if (Mapping) return;
	Mapping = NewObject<UInputMappingContext>(this, TEXT("IMC_ApeDriving"));
	Throttle = FApeInput::Action(this, TEXT("IA_Throttle"), EInputActionValueType::Axis1D);
	Brake = FApeInput::Action(this, TEXT("IA_Brake"), EInputActionValueType::Axis1D);
	Steer = FApeInput::Action(this, TEXT("IA_Steer"), EInputActionValueType::Axis1D);
	Handbrake = FApeInput::Action(this, TEXT("IA_Handbrake"), EInputActionValueType::Boolean);
	Exit = FApeInput::Action(this, TEXT("IA_ExitVehicle"), EInputActionValueType::Boolean);
	Look = FApeInput::Action(this, TEXT("IA_DriveLook"), EInputActionValueType::Axis2D);
	FApeInput::Map(this, Mapping, Throttle, EKeys::W);
	FApeInput::Map(this, Mapping, Throttle, EKeys::Gamepad_RightTriggerAxis);
	FApeInput::Map(this, Mapping, Brake, EKeys::S);
	FApeInput::Map(this, Mapping, Brake, EKeys::Gamepad_LeftTriggerAxis);
	FApeInput::Map(this, Mapping, Steer, EKeys::D);
	FApeInput::Map(this, Mapping, Steer, EKeys::A, true);
	FApeInput::Map(this, Mapping, Steer, EKeys::Gamepad_LeftX);
	FApeInput::Map(this, Mapping, Handbrake, EKeys::SpaceBar);
	FApeInput::Map(this, Mapping, Handbrake, EKeys::Gamepad_FaceButton_Right);
	FApeInput::Map(this, Mapping, Exit, EKeys::F);
	FApeInput::Map(this, Mapping, Exit, EKeys::Gamepad_FaceButton_Top);
	FApeInput::Map(this, Mapping, Look, EKeys::Mouse2D);
	FApeInput::Map(this, Mapping, Look, EKeys::Gamepad_Right2D);
}

static void ApplyMapping(AController* Controller, UInputMappingContext* Mapping)
{
	if (const APlayerController* PC = Cast<APlayerController>(Controller))
	{
		if (UEnhancedInputLocalPlayerSubsystem* Sub = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer()))
		{
			Sub->ClearAllMappings();
			Sub->AddMappingContext(Mapping, 0);
		}
	}
}

static void MakeChaseCamera(AActor* Owner, USceneComponent* Parent, TObjectPtr<USpringArmComponent>& Boom, TObjectPtr<UCameraComponent>& Cam)
{
	Boom = Owner->CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
	Boom->SetupAttachment(Parent);
	Boom->TargetArmLength = 650.f;
	Boom->SocketOffset = FVector(0.f, 0.f, 160.f);
	Boom->bUsePawnControlRotation = true;
	Boom->bEnableCameraLag = true;
	Boom->bEnableCameraRotationLag = true;
	Boom->CameraRotationLagSpeed = 6.f;
	Cam = Owner->CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	Cam->SetupAttachment(Boom, USpringArmComponent::SocketName);
	Cam->SetFieldOfView(80.f);
}

/* ---------------- Chaos car ---------------- */

UApeFrontWheel::UApeFrontWheel()
{
	WheelRadius = 36.f;
	WheelWidth = 22.f;
	bAffectedBySteering = true;
	MaxSteerAngle = 38.f;
	bAffectedByHandbrake = false;
	bAffectedByEngine = false;
	FrictionForceMultiplier = 3.f;
}

UApeRearWheel::UApeRearWheel()
{
	WheelRadius = 36.f;
	WheelWidth = 24.f;
	bAffectedBySteering = false;
	bAffectedByHandbrake = true;
	bAffectedByEngine = true;
	FrictionForceMultiplier = 3.f;
}

AApeChaosCar::AApeChaosCar()
{
	UChaosWheeledVehicleMovementComponent* M = CastChecked<UChaosWheeledVehicleMovementComponent>(GetVehicleMovement());
	M->ChassisHeight = 140.f;
	M->DragCoefficient = 0.31f;
	M->WheelSetups.SetNum(4);
	/* Bone names of Epic's Vehicle template SportsCar; change in BP_ApeCar for other meshes. */
	const TCHAR* Bones[4] = { TEXT("Phys_Wheel_FL"), TEXT("Phys_Wheel_FR"), TEXT("Phys_Wheel_BL"), TEXT("Phys_Wheel_BR") };
	for (int32 i = 0; i < 4; ++i)
	{
		M->WheelSetups[i].WheelClass = i < 2 ? UApeFrontWheel::StaticClass() : UApeRearWheel::StaticClass();
		M->WheelSetups[i].BoneName = Bones[i];
	}
	M->EngineSetup.MaxTorque = 450.f;
	M->EngineSetup.MaxRPM = 6500.f;
	M->TransmissionSetup.bUseAutomaticGears = true;
	M->TransmissionSetup.bUseAutoReverse = true;
	M->DifferentialSetup.DifferentialType = EVehicleDifferential::RearWheelDrive;
	M->SteeringSetup.SteeringType = ESteeringType::AngleRatio;
	MakeChaseCamera(this, GetMesh(), CameraBoom, Camera);
}

float AApeChaosCar::GetSpeedKmh() const
{
	return FMath::Abs(GetVehicleMovementComponent()->GetForwardSpeed()) * 0.036f;
}

void AApeChaosCar::NotifyControllerChanged()
{
	Super::NotifyControllerChanged();
	if (!Controls) { Controls = NewObject<UApeDriveInput>(this); Controls->Build(); }
	ApplyMapping(Controller, Controls->Mapping);
}

void AApeChaosCar::SetupPlayerInputComponent(UInputComponent* InputComp)
{
	Super::SetupPlayerInputComponent(InputComp);
	if (!Controls) { Controls = NewObject<UApeDriveInput>(this); Controls->Build(); }
	if (UEnhancedInputComponent* In = Cast<UEnhancedInputComponent>(InputComp))
	{
		for (ETriggerEvent E : { ETriggerEvent::Triggered, ETriggerEvent::Completed })
		{
			In->BindAction(Controls->Throttle, E, this, &AApeChaosCar::OnThrottle);
			In->BindAction(Controls->Brake, E, this, &AApeChaosCar::OnBrake);
			In->BindAction(Controls->Steer, E, this, &AApeChaosCar::OnSteer);
			In->BindAction(Controls->Handbrake, E, this, &AApeChaosCar::OnHandbrake);
		}
		In->BindAction(Controls->Look, ETriggerEvent::Triggered, this, &AApeChaosCar::OnLook);
		In->BindAction(Controls->Exit, ETriggerEvent::Started, this, &AApeChaosCar::OnExit);
	}
}

void AApeChaosCar::OnThrottle(const FInputActionValue& V) { GetVehicleMovementComponent()->SetThrottleInput(V.Get<float>()); }
void AApeChaosCar::OnBrake(const FInputActionValue& V) { GetVehicleMovementComponent()->SetBrakeInput(V.Get<float>()); }
void AApeChaosCar::OnSteer(const FInputActionValue& V) { GetVehicleMovementComponent()->SetSteeringInput(V.Get<float>()); }
void AApeChaosCar::OnHandbrake(const FInputActionValue& V) { GetVehicleMovementComponent()->SetHandbrakeInput(V.Get<bool>()); }
void AApeChaosCar::OnLook(const FInputActionValue& V) { const FVector2D L = V.Get<FVector2D>(); AddControllerYawInput(L.X); AddControllerPitchInput(-L.Y); }
void AApeChaosCar::OnExit() { if (AApeGameMode* GM = GetWorld()->GetAuthGameMode<AApeGameMode>()) GM->ExitVehicle(this); }

/* ---------------- Arcade car ---------------- */

AApeArcadeCar::AApeArcadeCar()
{
	PrimaryActorTick.bCanEverTick = true;
	Box = CreateDefaultSubobject<UBoxComponent>(TEXT("Box"));
	Box->InitBoxExtent(FVector(220.f, 90.f, 60.f));
	Box->SetCollisionProfileName(TEXT("Vehicle"));
	RootComponent = Box;
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
	Body = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Body"));
	Body->SetupAttachment(Box);
	Body->SetStaticMesh(Cube.Object);
	Body->SetRelativeScale3D(FVector(4.4f, 1.8f, 0.8f));
	Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Cabin = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Cabin"));
	Cabin->SetupAttachment(Box);
	Cabin->SetStaticMesh(Cube.Object);
	Cabin->SetRelativeLocation(FVector(-30.f, 0.f, 70.f));
	Cabin->SetRelativeScale3D(FVector(2.2f, 1.6f, 0.6f));
	Cabin->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	MakeChaseCamera(this, Box, CameraBoom, Camera);
	AutoPossessAI = EAutoPossessAI::Disabled;
}

void AApeArcadeCar::BeginPlay()
{
	Super::BeginPlay();
	if (UMaterialInterface* Base = Body->GetMaterial(0))
	{
		Body->CreateDynamicMaterialInstance(0, Base)->SetVectorParameterValue(TEXT("Color"), Paint);
		Cabin->CreateDynamicMaterialInstance(0, Base)->SetVectorParameterValue(TEXT("Color"), FLinearColor(0.05f, 0.07f, 0.1f));
	}
}

void AApeArcadeCar::TuneFromKind(float TopMs, float AccMs2, float BrakeMs2, float Turn)
{
	/* Browser units are m/s; the browser's car feels right at its own scale, so keep it 1:1. */
	if (TopMs > 0.f) TopSpeed = TopMs * 100.f;
	if (AccMs2 > 0.f) Accel = AccMs2 * 100.f;
	if (BrakeMs2 > 0.f) BrakeDecel = BrakeMs2 * 100.f;
	if (Turn > 0.f) TurnRate = FMath::RadiansToDegrees(Turn);
}

void AApeArcadeCar::NotifyControllerChanged()
{
	Super::NotifyControllerChanged();
	if (!Controls) { Controls = NewObject<UApeDriveInput>(this); Controls->Build(); }
	ApplyMapping(Controller, Controls->Mapping);
	if (!Controller) { ThrottleIn = BrakeIn = SteerIn = 0.f; bHandbrake = true; }
}

void AApeArcadeCar::SetupPlayerInputComponent(UInputComponent* InputComp)
{
	Super::SetupPlayerInputComponent(InputComp);
	if (!Controls) { Controls = NewObject<UApeDriveInput>(this); Controls->Build(); }
	if (UEnhancedInputComponent* In = Cast<UEnhancedInputComponent>(InputComp))
	{
		for (ETriggerEvent E : { ETriggerEvent::Triggered, ETriggerEvent::Completed })
		{
			In->BindAction(Controls->Throttle, E, this, &AApeArcadeCar::OnThrottle);
			In->BindAction(Controls->Brake, E, this, &AApeArcadeCar::OnBrake);
			In->BindAction(Controls->Steer, E, this, &AApeArcadeCar::OnSteer);
			In->BindAction(Controls->Handbrake, E, this, &AApeArcadeCar::OnHandbrake);
		}
		In->BindAction(Controls->Look, ETriggerEvent::Triggered, this, &AApeArcadeCar::OnLook);
		In->BindAction(Controls->Exit, ETriggerEvent::Started, this, &AApeArcadeCar::OnExit);
	}
}

void AApeArcadeCar::OnLook(const FInputActionValue& V) { const FVector2D L = V.Get<FVector2D>(); AddControllerYawInput(L.X); AddControllerPitchInput(-L.Y); }
void AApeArcadeCar::OnExit() { if (AApeGameMode* GM = GetWorld()->GetAuthGameMode<AApeGameMode>()) GM->ExitVehicle(this); }

void AApeArcadeCar::Tick(float Dt)
{
	Super::Tick(Dt);
	Dt = FMath::Min(Dt, 0.05f);
	/* Longitudinal: throttle forward, brake slows then reverses (at 40 % top speed). */
	if (ThrottleIn > 0.01f) Speed += Accel * ThrottleIn * Dt * (Speed < 0.f ? 2.f : 1.f);
	if (BrakeIn > 0.01f) Speed -= (Speed > 0.f ? BrakeDecel : Accel * 0.6f) * BrakeIn * Dt;
	if (ThrottleIn <= 0.01f && BrakeIn <= 0.01f) Speed = FMath::FInterpConstantTo(Speed, 0.f, Dt, 350.f);
	if (bHandbrake) Speed = FMath::FInterpConstantTo(Speed, 0.f, Dt, BrakeDecel * 1.4f);
	Speed = FMath::Clamp(Speed, -TopSpeed * 0.4f, TopSpeed);

	/* Steering scales with speed (no turning on the spot), sharper with the handbrake. */
	const float SpeedFrac = FMath::Clamp(FMath::Abs(Speed) / 600.f, 0.f, 1.f) * (1.f - 0.45f * FMath::Clamp(FMath::Abs(Speed) / TopSpeed, 0.f, 1.f));
	const float Yaw = SteerIn * TurnRate * SpeedFrac * (bHandbrake ? 1.6f : 1.f) * FMath::Sign(Speed) * Dt;
	AddActorWorldRotation(FRotator(0.f, Yaw, 0.f));

	FHitResult Hit;
	AddActorWorldOffset(GetActorForwardVector() * Speed * Dt, true, &Hit);
	if (Hit.bBlockingHit) Speed *= -0.25f; /* bump off walls */

	/* Ground follow and pitch to the slope. */
	FHitResult G;
	FCollisionQueryParams Q(SCENE_QUERY_STAT(ApeCarGround), false, this);
	const FVector P = GetActorLocation();
	if (GetWorld()->LineTraceSingleByChannel(G, P + FVector(0, 0, 200), P - FVector(0, 0, 800), ECC_Visibility, Q))
	{
		SetActorLocation(FVector(P.X, P.Y, FMath::FInterpTo(P.Z, G.ImpactPoint.Z + 60.f, Dt, 12.f)));
	}
}
