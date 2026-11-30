#include "ApeWorldBlockoutActor.h"
#include "ApeSharedContentSubsystem.h"
#include "ApeCoords.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/GameInstance.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeBlockout, Log, All);

namespace
{
	/* The engine cube is 100 cm on a side, centred on its pivot. */
	constexpr float CubeSize = 100.f;

	uint32 ColorKey(const FLinearColor& C)
	{
		/* Quantise to 4 bits per channel: ~a few dozen buckets per district, one draw each. */
		const FColor Q = C.ToFColor(true);
		return (uint32(Q.R >> 4) << 8) | (uint32(Q.G >> 4) << 4) | uint32(Q.B >> 4);
	}
}

AApeWorldBlockoutActor::AApeWorldBlockoutActor()
{
	PrimaryActorTick.bCanEverTick = false;
	Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	RootComponent = Root;

	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
	static ConstructorHelpers::FObjectFinder<UMaterialInterface> Mat(TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
	CubeMesh = Cube.Object;
	BaseMaterial = Mat.Object;
}

void AApeWorldBlockoutActor::BeginPlay()
{
	Super::BeginPlay();
	if (Built.Num() == 0) Rebuild();
}

void AApeWorldBlockoutActor::Clear()
{
	for (UActorComponent* C : Built) if (C) C->DestroyComponent();
	Built.Reset();
	Buckets.Reset();
}

UHierarchicalInstancedStaticMeshComponent* AApeWorldBlockoutActor::GetBucket(const FLinearColor& Color)
{
	const uint32 Key = ColorKey(Color);
	if (TObjectPtr<UHierarchicalInstancedStaticMeshComponent>* Found = Buckets.Find(Key)) return *Found;

	UHierarchicalInstancedStaticMeshComponent* H = NewObject<UHierarchicalInstancedStaticMeshComponent>(this);
	H->SetStaticMesh(CubeMesh);
	H->SetMobility(EComponentMobility::Static);
	H->SetCollisionProfileName(TEXT("BlockAll"));
	H->SetupAttachment(Root);
	if (BaseMaterial)
	{
		UMaterialInstanceDynamic* MID = UMaterialInstanceDynamic::Create(BaseMaterial, this);
		MID->SetVectorParameterValue(TEXT("Color"), Color);
		H->SetMaterial(0, MID);
	}
	H->RegisterComponent();
	Built.Add(H);
	Buckets.Add(Key, H);
	return H;
}

void AApeWorldBlockoutActor::Rebuild()
{
	Clear();
	UWorld* W = GetWorld();
	UGameInstance* GI = W ? W->GetGameInstance() : nullptr;
	UApeSharedContentSubsystem* Shared = GI ? GI->GetSubsystem<UApeSharedContentSubsystem>() : nullptr;
	if (!Shared || !Shared->LoadWorld(WorldId, World))
	{
		UE_LOG(LogApeBlockout, Error, TEXT("No shared world data for %s (run tools/desktop/export_shared.mjs)"), *WorldId.ToString());
		return;
	}

	FVector Focus = FVector::ZeroVector;
	if (const FApePlace* P = World.FindPlace(FocusPlace)) Focus = P->Location;
	const float RadiusCm = DistrictRadiusM * FApeCoords::MetresToCm;
	auto InDistrict = [&](const FVector& Pt) { return RadiusCm <= 0.f || FVector::Dist2D(Pt, Focus) <= RadiusCm; };

	/* Ground slab under the district. */
	FBox Extent(ForceInit);
	for (const FApePlace& P : World.Places) if (InDistrict(P.Location)) Extent += P.Location;
	for (const FApeBlock& B : World.Blockout) if (InDistrict(B.Bounds.GetCenter())) Extent += B.Bounds;
	if (Extent.IsValid)
	{
		const FVector C = Extent.GetCenter(), S = Extent.GetSize() + FVector(8000.f, 8000.f, 0.f);
		GetBucket(FLinearColor(0.32f, 0.34f, 0.27f))->AddInstance(
			FTransform(FRotator::ZeroRotator, FVector(C.X, C.Y, -50.f), FVector(S.X / CubeSize, S.Y / CubeSize, 1.f)), true);
	}

	/* Streets: thin dark slabs along each segment. */
	for (const FApeRoad& R : World.Roads)
	{
		const FVector Mid = (R.Start + R.End) * 0.5f;
		if (!InDistrict(Mid) && !InDistrict(R.Start) && !InDistrict(R.End)) continue;
		const FVector D = R.End - R.Start;
		const float Len = D.Size2D();
		if (Len < 1.f) continue;
		const FRotator Rot(0.f, FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X)), 0.f);
		GetBucket(FLinearColor(0.09f, 0.09f, 0.1f))->AddInstance(
			FTransform(Rot, FVector(Mid.X, Mid.Y, 2.f), FVector(Len / CubeSize, FMath::Max(R.WidthCm, 300.f) / CubeSize, 0.04f)), true);
	}

	/* Buildings / walls. */
	int32 Count = 0;
	for (const FApeBlock& B : World.Blockout)
	{
		const FVector C = B.Bounds.GetCenter(), S = B.Bounds.GetSize();
		if (!InDistrict(C) || S.Z < 1.f) continue;
		GetBucket(B.Color)->AddInstance(FTransform(FRotator::ZeroRotator, C, S / CubeSize), true);
		++Count;
	}

	/* Landmark labels. */
	if (bShowLabels)
	{
		for (const FApePlace& P : World.Places)
		{
			if (!InDistrict(P.Location) || P.Id.ToString().StartsWith(TEXT("lw_store"))) continue;
			UTextRenderComponent* T = NewObject<UTextRenderComponent>(this);
			T->SetupAttachment(Root);
			T->SetWorldLocation(P.Location + FVector(0.f, 0.f, 650.f));
			T->SetText(FText::FromString(P.Name.En.IsEmpty() ? P.Id.ToString() : P.Name.En));
			T->SetHorizontalAlignment(EHTA_Center);
			T->SetWorldSize(80.f);
			T->SetTextRenderColor(FColor(255, 230, 120));
			T->SetCollisionEnabled(ECollisionEnabled::NoCollision);
			T->RegisterComponent();
			Built.Add(T);
		}
	}
	UE_LOG(LogApeBlockout, Log, TEXT("Block-out %s: %d blocks in %d colour buckets, %d roads"), *WorldId.ToString(), Count, Buckets.Num(), World.Roads.Num());
}

bool AApeWorldBlockoutActor::GetSpawnTransform(FName Preferred, FTransform& Out) const
{
	const FApePlace* P = World.Arrivals.Find(Preferred);
	if (!P) P = World.FindPlace(Preferred);
	if (!P && World.Arrivals.Num() > 0) { auto It = World.Arrivals.CreateConstIterator(); P = &It.Value(); }
	if (!P) return false;
	Out = FTransform(FRotator(0.f, P->Yaw, 0.f), P->Location + FVector(0.f, 0.f, World.GroundHeightCm(P->Location) + 120.f));
	return true;
}
