#include "ApeNpcActor.h"
#include "ApeNPCSimSubsystem.h"
#include "Components/StaticMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

AApeNpcActor::AApeNpcActor()
{
	PrimaryActorTick.bCanEverTick = true;
	Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	RootComponent = Root;
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cyl(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Sph(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
	Body = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Body"));
	Body->SetupAttachment(Root);
	Body->SetStaticMesh(Cyl.Object);
	Body->SetRelativeLocation(FVector(0, 0, 70));
	Body->SetRelativeScale3D(FVector(0.55f, 0.45f, 1.2f));
	Body->SetCollisionProfileName(TEXT("Pawn"));
	Head = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Head"));
	Head->SetupAttachment(Root);
	Head->SetStaticMesh(Sph.Object);
	Head->SetRelativeLocation(FVector(0, 0, 160));
	Head->SetRelativeScale3D(FVector(0.42f));
	Head->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Label = CreateDefaultSubobject<UTextRenderComponent>(TEXT("Label"));
	Label->SetupAttachment(Root);
	Label->SetRelativeLocation(FVector(0, 0, 215));
	Label->SetHorizontalAlignment(EHTA_Center);
	Label->SetWorldSize(28.f);
	Label->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}

void AApeNpcActor::Bind(int32 InResidentIndex, FName InNpcId, const FString& InName, const FLinearColor& Color)
{
	ResidentIndex = InResidentIndex;
	NpcId = InNpcId;
	DisplayName = InName;
	Label->SetText(FText::FromString(InName));
	Label->SetVisibility(!InNpcId.IsNone());
	if (UMaterialInterface* Base = Body->GetMaterial(0))
	{
		Body->CreateDynamicMaterialInstance(0, Base)->SetVectorParameterValue(TEXT("Color"), Color);
		Head->CreateDynamicMaterialInstance(0, Base)->SetVectorParameterValue(TEXT("Color"), FLinearColor(0.45f, 0.32f, 0.25f));
	}
}

void AApeNpcActor::FaceTowards(const FVector& Point)
{
	const FVector D = Point - GetActorLocation();
	SetActorRotation(FRotator(0.f, D.Rotation().Yaw, 0.f));
	TalkHold = 4.f;
}

void AApeNpcActor::Tick(float Dt)
{
	Super::Tick(Dt);
	UApeNPCSimSubsystem* Sim = GetWorld()->GetSubsystem<UApeNPCSimSubsystem>();
	if (!Sim || !Sim->GetResidents().IsValidIndex(ResidentIndex)) return;
	FApeResident& R = Sim->GetResidents()[ResidentIndex];
	if (TalkHold > 0.f) { TalkHold -= Dt; return; } /* stands still while talking */

	FVector P = GetActorLocation();
	const FVector To = R.Target - P;
	const float Dist = To.Size2D();
	if (Dist > 80.f)
	{
		const FVector Step = To.GetSafeNormal2D() * FMath::Min(Dist, R.WalkSpeedCm * Dt);
		P += Step;
		SetActorRotation(FMath::RInterpTo(GetActorRotation(), FRotator(0.f, Step.Rotation().Yaw, 0.f), Dt, 8.f));
	}
	/* Follow the ground (ignore pawns). */
	FHitResult Hit;
	FCollisionQueryParams Q(SCENE_QUERY_STAT(ApeNpcGround), false, this);
	if (GetWorld()->LineTraceSingleByChannel(Hit, P + FVector(0, 0, 300), P - FVector(0, 0, 600), ECC_Visibility, Q)) P.Z = Hit.ImpactPoint.Z;
	SetActorLocation(P);
	R.Location = P;
}
