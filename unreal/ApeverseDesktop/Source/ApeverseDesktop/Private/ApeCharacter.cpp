#include "ApeCharacter.h"
#include "ApeInput.h"
#include "ApeGameMode.h"
#include "ApeGraphicsPresets.h"
#include "ApeNpcActor.h"
#include "ApeWorldBlockoutActor.h"
#include "ApeSharedContentSubsystem.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "Engine/LocalPlayer.h"
#include "Engine/StaticMesh.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpringArmComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

AApeCharacter::AApeCharacter()
{
	PrimaryActorTick.bCanEverTick = true;
	GetCapsuleComponent()->InitCapsuleSize(38.f, 92.f);

	bUseControllerRotationYaw = false;
	UCharacterMovementComponent* Move = GetCharacterMovement();
	Move->bOrientRotationToMovement = true;
	Move->RotationRate = FRotator(0.f, 540.f, 0.f);
	Move->MaxWalkSpeed = WalkSpeed;
	Move->JumpZVelocity = 520.f;
	Move->AirControl = 0.35f;
	Move->BrakingDecelerationWalking = 1800.f;

	CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
	CameraBoom->SetupAttachment(RootComponent);
	CameraBoom->TargetArmLength = 420.f;
	CameraBoom->SocketOffset = FVector(0.f, 45.f, 70.f);
	CameraBoom->bUsePawnControlRotation = true;
	CameraBoom->bEnableCameraLag = true;
	CameraBoom->CameraLagSpeed = 12.f;
	FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
	FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
	FollowCamera->bUsePawnControlRotation = false;
	FollowCamera->SetFieldOfView(70.f);

	/* Placeholder ape from basic shapes (replaced by the skinned character in Milestone C). */
	const TCHAR* Sphere = TEXT("/Engine/BasicShapes/Sphere.Sphere");
	const TCHAR* Cyl = TEXT("/Engine/BasicShapes/Cylinder.Cylinder");
	AddPart(TEXT("Torso"), Cyl, FVector(0, 0, 5), FVector(0.62f, 0.5f, 0.7f), ShirtColor);
	AddPart(TEXT("Belly"), Sphere, FVector(9, 0, -10), FVector(0.48f, 0.45f, 0.5f), FurColor);
	AddPart(TEXT("Head"), Sphere, FVector(4, 0, 62), FVector(0.5f, 0.48f, 0.48f), FurColor);
	AddPart(TEXT("Muzzle"), Sphere, FVector(24, 0, 54), FVector(0.28f, 0.32f, 0.22f), FLinearColor(0.72f, 0.56f, 0.45f));
	AddPart(TEXT("ArmL"), Cyl, FVector(0, -38, 0), FVector(0.18f, 0.18f, 0.75f), FurColor);
	AddPart(TEXT("ArmR"), Cyl, FVector(0, 38, 0), FVector(0.18f, 0.18f, 0.75f), FurColor);
	AddPart(TEXT("LegL"), Cyl, FVector(0, -15, -62), FVector(0.22f, 0.22f, 0.55f), FurColor);
	AddPart(TEXT("LegR"), Cyl, FVector(0, 15, -62), FVector(0.22f, 0.22f, 0.55f), FurColor);
}

UStaticMeshComponent* AApeCharacter::AddPart(const TCHAR* Name, const TCHAR* MeshPath, const FVector& Loc, const FVector& Scale, const FLinearColor& Color)
{
	UStaticMeshComponent* C = CreateDefaultSubobject<UStaticMeshComponent>(Name);
	C->SetupAttachment(GetCapsuleComponent());
	ConstructorHelpers::FObjectFinder<UStaticMesh> Mesh(MeshPath);
	if (Mesh.Succeeded()) C->SetStaticMesh(Mesh.Object);
	C->SetRelativeLocation(Loc);
	C->SetRelativeScale3D(Scale);
	C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	C->SetCastShadow(true);
	BodyParts.Add(C);
	BodyColors.Add(Color);
	return C;
}

void AApeCharacter::BeginPlay()
{
	Super::BeginPlay();
	for (int32 i = 0; i < BodyParts.Num(); ++i)
	{
		if (UMaterialInterface* Base = BodyParts[i]->GetMaterial(0))
		{
			UMaterialInstanceDynamic* MID = BodyParts[i]->CreateDynamicMaterialInstance(0, Base);
			MID->SetVectorParameterValue(TEXT("Color"), BodyColors.IsValidIndex(i) ? BodyColors[i] : FurColor);
		}
	}
}

void AApeCharacter::EnsureInput()
{
	if (Mapping) return;
	Mapping = NewObject<UInputMappingContext>(this, TEXT("IMC_ApeOnFoot"));
	MoveAction = FApeInput::Action(this, TEXT("IA_Move"), EInputActionValueType::Axis2D);
	LookAction = FApeInput::Action(this, TEXT("IA_Look"), EInputActionValueType::Axis2D);
	JumpAction = FApeInput::Action(this, TEXT("IA_Jump"), EInputActionValueType::Boolean);
	RunAction = FApeInput::Action(this, TEXT("IA_Run"), EInputActionValueType::Boolean);
	InteractAction = FApeInput::Action(this, TEXT("IA_Interact"), EInputActionValueType::Boolean);
	VehicleAction = FApeInput::Action(this, TEXT("IA_Vehicle"), EInputActionValueType::Boolean);
	PresetAction = FApeInput::Action(this, TEXT("IA_Preset"), EInputActionValueType::Boolean);
	FApeInput::MapMove(this, Mapping, MoveAction);
	FApeInput::Map(this, Mapping, LookAction, EKeys::Mouse2D);
	FApeInput::Map(this, Mapping, LookAction, EKeys::Gamepad_Right2D);
	FApeInput::Map(this, Mapping, JumpAction, EKeys::SpaceBar);
	FApeInput::Map(this, Mapping, JumpAction, EKeys::Gamepad_FaceButton_Bottom);
	FApeInput::Map(this, Mapping, RunAction, EKeys::LeftShift);
	FApeInput::Map(this, Mapping, RunAction, EKeys::Gamepad_LeftThumbstick);
	FApeInput::Map(this, Mapping, InteractAction, EKeys::E);
	FApeInput::Map(this, Mapping, InteractAction, EKeys::Gamepad_FaceButton_Left);
	FApeInput::Map(this, Mapping, VehicleAction, EKeys::F);
	FApeInput::Map(this, Mapping, VehicleAction, EKeys::Gamepad_FaceButton_Top);
	FApeInput::Map(this, Mapping, PresetAction, EKeys::F5);
}

void AApeCharacter::NotifyControllerChanged()
{
	Super::NotifyControllerChanged();
	EnsureInput();
	if (const APlayerController* PC = Cast<APlayerController>(Controller))
	{
		if (UEnhancedInputLocalPlayerSubsystem* Sub = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer()))
		{
			Sub->ClearAllMappings();
			Sub->AddMappingContext(Mapping, 0);
		}
	}
}

void AApeCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	EnsureInput();
	if (UEnhancedInputComponent* In = Cast<UEnhancedInputComponent>(PlayerInputComponent))
	{
		In->BindAction(MoveAction, ETriggerEvent::Triggered, this, &AApeCharacter::OnMove);
		In->BindAction(LookAction, ETriggerEvent::Triggered, this, &AApeCharacter::OnLook);
		In->BindAction(JumpAction, ETriggerEvent::Started, this, &ACharacter::Jump);
		In->BindAction(JumpAction, ETriggerEvent::Completed, this, &ACharacter::StopJumping);
		In->BindAction(RunAction, ETriggerEvent::Started, this, &AApeCharacter::OnRunStart);
		In->BindAction(RunAction, ETriggerEvent::Completed, this, &AApeCharacter::OnRunStop);
		In->BindAction(InteractAction, ETriggerEvent::Started, this, &AApeCharacter::OnInteract);
		In->BindAction(VehicleAction, ETriggerEvent::Started, this, &AApeCharacter::OnVehicle);
		In->BindAction(PresetAction, ETriggerEvent::Started, this, &AApeCharacter::OnPreset);
	}
}

void AApeCharacter::OnMove(const FInputActionValue& V)
{
	const FVector2D In = V.Get<FVector2D>();
	if (!Controller) return;
	const FRotator Yaw(0.f, Controller->GetControlRotation().Yaw, 0.f);
	AddMovementInput(FRotationMatrix(Yaw).GetUnitAxis(EAxis::X), In.Y);
	AddMovementInput(FRotationMatrix(Yaw).GetUnitAxis(EAxis::Y), In.X);
}

void AApeCharacter::OnLook(const FInputActionValue& V)
{
	const FVector2D In = V.Get<FVector2D>();
	AddControllerYawInput(In.X);
	AddControllerPitchInput(-In.Y);
}

void AApeCharacter::OnRunStart() { GetCharacterMovement()->MaxWalkSpeed = RunSpeed; }
void AApeCharacter::OnRunStop() { GetCharacterMovement()->MaxWalkSpeed = WalkSpeed; }

void AApeCharacter::OnPreset()
{
	if (UApeGraphicsPresets* G = GetGameInstance()->GetSubsystem<UApeGraphicsPresets>()) G->CyclePreset();
}

void AApeCharacter::OnVehicle()
{
	if (AApeGameMode* GM = GetWorld()->GetAuthGameMode<AApeGameMode>()) GM->TryEnterNearestVehicle(this);
}

void AApeCharacter::OnInteract()
{
	/* Named NPC in reach: cycle through their greetings and barks from the shared catalogue. */
	const FVector Me = GetActorLocation();
	AApeNpcActor* Best = nullptr; float BestD = 260.f;
	for (TActorIterator<AApeNpcActor> It(GetWorld()); It; ++It)
	{
		const float D = FVector::Dist2D(It->GetActorLocation(), Me);
		if (D < BestD && !It->NpcId.IsNone()) { BestD = D; Best = *It; }
	}
	if (Best)
	{
		FApeNpcDef Def;
		const UApeSharedContentSubsystem* Shared = GetGameInstance()->GetSubsystem<UApeSharedContentSubsystem>();
		if (Shared && Shared->FindNpc(Best->NpcId, Def))
		{
			TArray<FApeText> Lines = Def.Greetings; Lines.Append(Def.Barks);
			const FString Say = Lines.Num() ? Lines[LineCursor++ % Lines.Num()].En.Replace(TEXT("{player}"), TEXT("traveller")) : TEXT("...");
			LastLine = FString::Printf(TEXT("%s (%s): %s"), *Def.Name, *Def.Title.En, *Say);
			Best->FaceTowards(Me);
		}
		return;
	}
	/* Otherwise the nearest browser interactable (shops, doors, stages...). */
	for (TActorIterator<AApeWorldBlockoutActor> It(GetWorld()); It; ++It)
	{
		for (const FApeInteractable& I : It->GetWorldData().Interactables)
		{
			if (FVector::Dist2D(I.Location, Me) < I.RadiusCm + 80.f && !I.Label.IsEmpty())
			{
				LastLine = FString::Printf(TEXT("%s (gameplay for this arrives in Milestone D)"), *I.Label);
				return;
			}
		}
	}
}

void AApeCharacter::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	/* Prompt for the HUD. */
	Prompt.Reset();
	const FVector Me = GetActorLocation();
	for (TActorIterator<AApeNpcActor> It(GetWorld()); It; ++It)
	{
		if (!It->NpcId.IsNone() && FVector::Dist2D(It->GetActorLocation(), Me) < 260.f) { Prompt = FString::Printf(TEXT("E: talk to %s"), *It->DisplayName); return; }
	}
	if (AApeGameMode* GM = GetWorld()->GetAuthGameMode<AApeGameMode>())
	{
		if (GM->FindNearestVehicle(Me, 400.f)) Prompt = TEXT("F: drive");
	}
}
