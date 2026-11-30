#include "ApeSharedContentSubsystem.h"
#include "ApeCoords.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "HAL/FileManager.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeShared, Log, All);

namespace ApeJson
{
	static TSharedPtr<FJsonObject> ReadFile(const FString& Path)
	{
		FString Text;
		if (!FFileHelper::LoadFileToString(Text, *Path)) return nullptr;
		TSharedPtr<FJsonObject> Root;
		const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text);
		return FJsonSerializer::Deserialize(Reader, Root) ? Root : nullptr;
	}

	/** {en, es} object, plain string, or missing. */
	static FApeText Text(const TSharedPtr<FJsonObject>& Obj, const FString& Field)
	{
		FApeText T;
		if (!Obj.IsValid()) return T;
		const TSharedPtr<FJsonValue> V = Obj->TryGetField(Field);
		if (!V.IsValid()) return T;
		if (V->Type == EJson::String) { T.En = V->AsString(); return T; }
		if (V->Type == EJson::Object)
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			O->TryGetStringField(TEXT("en"), T.En);
			O->TryGetStringField(TEXT("es"), T.Es);
		}
		return T;
	}

	static double Num(const TArray<TSharedPtr<FJsonValue>>& A, int32 I) { return A.IsValidIndex(I) ? A[I]->AsNumber() : 0.0; }

	static FLinearColor Hex(const FString& S, const FLinearColor& Fallback)
	{
		if (S.Len() < 7 || S[0] != TEXT('#')) return Fallback;
		return FLinearColor(FColor::FromHex(S));
	}

	static TArray<FApeText> Lines(const TSharedPtr<FJsonObject>& Obj, const FString& Field)
	{
		TArray<FApeText> Out;
		const TArray<TSharedPtr<FJsonValue>>* Arr = nullptr;
		if (Obj.IsValid() && Obj->TryGetArrayField(Field, Arr))
		{
			for (const TSharedPtr<FJsonValue>& V : *Arr)
			{
				if (V->Type != EJson::Object) continue;
				FApeText T;
				V->AsObject()->TryGetStringField(TEXT("en"), T.En);
				V->AsObject()->TryGetStringField(TEXT("es"), T.Es);
				Out.Add(T);
			}
		}
		return Out;
	}
}

float FApeWorldData::GroundHeightCm(const FVector& UELocation) const
{
	if (SurfaceStep <= 0.f || SurfaceCols <= 0 || SurfaceHeights.Num() == 0) return 0.f;
	const FVector2D B = FApeCoords::ToBrowser2D(UELocation);
	const float Fx = (B.X - SurfaceOrigin.X) / SurfaceStep, Fz = (B.Y - SurfaceOrigin.Y) / SurfaceStep;
	const int32 Rows = SurfaceHeights.Num() / SurfaceCols;
	if (Fx < 0.f || Fz < 0.f || Fx >= SurfaceCols - 1 || Fz >= Rows - 1) return 0.f;
	const int32 X0 = FMath::FloorToInt(Fx), Z0 = FMath::FloorToInt(Fz);
	const float Tx = Fx - X0, Tz = Fz - Z0;
	auto H = [&](int32 X, int32 Z) { return SurfaceHeights[Z * SurfaceCols + X]; };
	const float Top = FMath::Lerp(H(X0, Z0), H(X0 + 1, Z0), Tx), Bot = FMath::Lerp(H(X0, Z0 + 1), H(X0 + 1, Z0 + 1), Tx);
	return FMath::Lerp(Top, Bot, Tz) * FApeCoords::MetresToCm;
}

void UApeSharedContentSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);
	ContentDir = ResolveContentDir();
	bLoaded = !ContentDir.IsEmpty() && LoadCatalogs();
	if (!bLoaded)
	{
		UE_LOG(LogApeShared, Warning, TEXT("Shared content not found. Run: node tools/desktop/export_shared.mjs (see BUILD_INSTRUCTIONS.md)."));
	}
}

FString UApeSharedContentSubsystem::ResolveContentDir() const
{
	TArray<FString> Candidates;
	FString Arg;
	if (FParse::Value(FCommandLine::Get(), TEXT("ApeShared="), Arg)) Candidates.Add(Arg);
	Candidates.Add(FPaths::ProjectContentDir() / TEXT("SharedContent"));
	Candidates.Add(FPaths::ProjectDir() / TEXT("../../shared/export"));
	for (FString C : Candidates)
	{
		FPaths::NormalizeDirectoryName(C);
		FPaths::CollapseRelativeDirectories(C);
		if (IFileManager::Get().FileExists(*(C / TEXT("manifest.json"))))
		{
			UE_LOG(LogApeShared, Log, TEXT("Shared content: %s"), *C);
			return C;
		}
	}
	return FString();
}

bool UApeSharedContentSubsystem::LoadCatalogs()
{
	using namespace ApeJson;
	const TSharedPtr<FJsonObject> Manifest = ReadFile(ContentDir / TEXT("manifest.json"));
	if (!Manifest.IsValid() || Manifest->GetStringField(TEXT("format")) != TEXT("apeverse-shared/1"))
	{
		UE_LOG(LogApeShared, Error, TEXT("manifest.json missing or not apeverse-shared/1"));
		return false;
	}
	Manifest->TryGetStringField(TEXT("sourceCommit"), SourceCommit);

	if (const TSharedPtr<FJsonObject> NpcRoot = ReadFile(ContentDir / TEXT("catalog/npcs.json")))
	{
		const TSharedPtr<FJsonObject>* NpcMap = nullptr;
		if (NpcRoot->TryGetObjectField(TEXT("npcs"), NpcMap))
		{
			for (const auto& Pair : (*NpcMap)->Values)
			{
				const TSharedPtr<FJsonObject> O = Pair.Value->AsObject();
				FApeNpcDef D;
				D.Id = FName(*Pair.Key);
				O->TryGetStringField(TEXT("name"), D.Name);
				D.Title = Text(O, TEXT("title"));
				O->TryGetStringField(TEXT("persona"), D.Persona);
				FString Col; O->TryGetStringField(TEXT("color"), Col);
				D.Color = Hex(Col, FLinearColor::White);
				D.Greetings = Lines(O, TEXT("greet"));
				D.Barks = Lines(O, TEXT("barks"));
				Npcs.Add(D.Id, D);
			}
		}
	}

	if (const TSharedPtr<FJsonObject> MisRoot = ReadFile(ContentDir / TEXT("catalog/missions.json")))
	{
		const TArray<TSharedPtr<FJsonValue>>* Arr = nullptr;
		if (MisRoot->TryGetArrayField(TEXT("missions"), Arr))
		{
			for (const TSharedPtr<FJsonValue>& V : *Arr)
			{
				const TSharedPtr<FJsonObject> O = V->AsObject();
				FApeMissionDef M;
				M.Id = FName(O->GetStringField(TEXT("id")));
				M.WorldId = FName(O->GetStringField(TEXT("world")));
				FString S;
				if (O->TryGetStringField(TEXT("giver"), S)) M.Giver = FName(*S);
				if (O->TryGetStringField(TEXT("cat"), S)) M.Category = FName(*S);
				M.Title = Text(O, TEXT("title"));
				M.Blurb = Text(O, TEXT("blurb"));
				O->TryGetBoolField(TEXT("repeat"), M.bRepeatable);
				const TArray<TSharedPtr<FJsonValue>>* Stages = nullptr;
				if (O->TryGetArrayField(TEXT("stages"), Stages)) M.StageCount = Stages->Num();
				const TSharedPtr<FJsonObject>* Reward = nullptr;
				if (O->TryGetObjectField(TEXT("reward"), Reward))
				{
					const TSharedPtr<FJsonValue> Money = (*Reward)->TryGetField(TEXT("money"));
					M.RewardMoney = (Money.IsValid() && Money->Type == EJson::Number) ? static_cast<int32>(Money->AsNumber()) : -1;
				}
				Missions.Add(M);
			}
		}
	}

	if (const TSharedPtr<FJsonObject> Eco = ReadFile(ContentDir / TEXT("catalog/economy.json")))
	{
		const TArray<TSharedPtr<FJsonValue>>* Arr = nullptr;
		if (Eco->TryGetArrayField(TEXT("homes"), Arr))
		{
			for (const TSharedPtr<FJsonValue>& V : *Arr)
			{
				const TSharedPtr<FJsonObject> O = V->AsObject();
				FApeHomeDef H;
				H.Id = FName(O->GetStringField(TEXT("id")));
				H.WorldId = FName(O->GetStringField(TEXT("world")));
				H.Name = Text(O, TEXT("name"));
				FString Cat; if (O->TryGetStringField(TEXT("cat"), Cat)) H.Category = FName(*Cat);
				O->TryGetNumberField(TEXT("rent"), H.Rent);
				O->TryGetNumberField(TEXT("rentDays"), H.RentDays);
				O->TryGetNumberField(TEXT("price"), H.Price);
				O->TryGetBoolField(TEXT("starter"), H.bStarter);
				Homes.Add(H);
			}
		}
		if (Eco->TryGetArrayField(TEXT("vehicles"), Arr))
		{
			for (const TSharedPtr<FJsonValue>& V : *Arr)
			{
				const TSharedPtr<FJsonObject> O = V->AsObject();
				FApeVehicleKind K;
				K.Id = FName(O->GetStringField(TEXT("id")));
				K.Name = Text(O, TEXT("name"));
				double D = 0;
				if (O->TryGetNumberField(TEXT("topSpeed"), D)) K.TopSpeed = D;
				if (O->TryGetNumberField(TEXT("accel"), D)) K.Accel = D;
				if (O->TryGetNumberField(TEXT("brake"), D)) K.Brake = D;
				if (O->TryGetNumberField(TEXT("turn"), D)) K.Turn = D;
				FString E; if (O->TryGetStringField(TEXT("engine"), E)) K.Engine = FName(*E);
				VehicleKinds.Add(K.Id, K);
			}
		}
	}

	if (const TSharedPtr<FJsonObject> ItemRoot = ReadFile(ContentDir / TEXT("catalog/items.json")))
	{
		const TSharedPtr<FJsonObject>* ItemMap = nullptr;
		if (ItemRoot->TryGetObjectField(TEXT("items"), ItemMap))
		{
			for (const auto& Pair : (*ItemMap)->Values)
			{
				const TSharedPtr<FJsonObject> O = Pair.Value->AsObject();
				FApeItemDef I;
				I.Id = FName(*Pair.Key);
				I.Name = Text(O, TEXT("n"));
				FString Cat; if (O->TryGetStringField(TEXT("cat"), Cat)) I.Category = FName(*Cat);
				O->TryGetNumberField(TEXT("price"), I.Price);
				Items.Add(I.Id, I);
			}
		}
	}

	UE_LOG(LogApeShared, Log, TEXT("Shared content %s: %d NPCs, %d missions, %d homes, %d vehicle kinds, %d items"),
		*SourceCommit.Left(7), Npcs.Num(), Missions.Num(), Homes.Num(), VehicleKinds.Num(), Items.Num());
	return Npcs.Num() > 0 && Missions.Num() > 0;
}

bool UApeSharedContentSubsystem::ParseWorldJson(const FString& Json, FApeWorldData& Out, FString& OutError)
{
	using namespace ApeJson;
	TSharedPtr<FJsonObject> Root;
	const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Json);
	if (!FJsonSerializer::Deserialize(Reader, Root) || !Root.IsValid()) { OutError = TEXT("invalid JSON"); return false; }
	if (Root->GetStringField(TEXT("format")) != TEXT("apeverse-world/1")) { OutError = TEXT("not apeverse-world/1"); return false; }

	Out = FApeWorldData();
	Out.WorldId = FName(Root->GetStringField(TEXT("world")));
	Root->TryGetStringField(TEXT("name"), Out.Name);

	const TArray<TSharedPtr<FJsonValue>>* Arr = nullptr;
	if (Root->TryGetArrayField(TEXT("places"), Arr))
	{
		for (const TSharedPtr<FJsonValue>& V : *Arr)
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			FApePlace P;
			P.Id = FName(O->GetStringField(TEXT("id")));
			P.Name = Text(O, TEXT("name"));
			P.Location = FApeCoords::ToUE2D(O->GetNumberField(TEXT("x")), O->GetNumberField(TEXT("z")));
			double Yaw = 0; O->TryGetNumberField(TEXT("yaw"), Yaw);
			P.Yaw = FApeCoords::YawToUE(Yaw);
			Out.Places.Add(P);
		}
	}
	const TSharedPtr<FJsonObject>* Arrivals = nullptr;
	if (Root->TryGetObjectField(TEXT("arrivals"), Arrivals))
	{
		for (const auto& Pair : (*Arrivals)->Values)
		{
			const TSharedPtr<FJsonObject> O = Pair.Value->AsObject();
			if (!O.IsValid()) continue;
			FApePlace P;
			P.Id = FName(*Pair.Key);
			double X = 0, Z = 0, Yaw = 0;
			O->TryGetNumberField(TEXT("x"), X); O->TryGetNumberField(TEXT("z"), Z); O->TryGetNumberField(TEXT("yaw"), Yaw);
			P.Location = FApeCoords::ToUE2D(X, Z);
			P.Yaw = FApeCoords::YawToUE(Yaw);
			Out.Arrivals.Add(P.Id, P);
		}
	}
	const TSharedPtr<FJsonObject>* Colliders = nullptr;
	if (Root->TryGetObjectField(TEXT("colliders"), Colliders))
	{
		if ((*Colliders)->TryGetArrayField(TEXT("boxes"), Arr))
		{
			for (const TSharedPtr<FJsonValue>& V : *Arr)
			{
				const TArray<TSharedPtr<FJsonValue>>& B = V->AsArray();
				Out.ColliderBoxes.Add(FApeCoords::BoxToUE(Num(B, 0), Num(B, 1), Num(B, 2), Num(B, 3), 0.0, 3.0));
			}
		}
		if ((*Colliders)->TryGetArrayField(TEXT("circles"), Arr))
		{
			for (const TSharedPtr<FJsonValue>& V : *Arr)
			{
				if (V->Type != EJson::Array) continue;
				const TArray<TSharedPtr<FJsonValue>>& C = V->AsArray();
				const FVector P = FApeCoords::ToUE2D(Num(C, 0), Num(C, 1));
				Out.ColliderCircles.Add(FVector(P.X, P.Y, Num(C, 2) * FApeCoords::MetresToCm));
			}
		}
	}
	if (Root->TryGetArrayField(TEXT("roads"), Arr))
	{
		for (const TSharedPtr<FJsonValue>& V : *Arr)
		{
			const TArray<TSharedPtr<FJsonValue>>& R = V->AsArray();
			FApeRoad Road;
			Road.Start = FApeCoords::ToUE2D(Num(R, 0), Num(R, 1));
			Road.End = FApeCoords::ToUE2D(Num(R, 2), Num(R, 3));
			Road.WidthCm = Num(R, 4) * FApeCoords::MetresToCm;
			Out.Roads.Add(Road);
		}
	}
	if (Root->TryGetArrayField(TEXT("blockout"), Arr))
	{
		for (const TSharedPtr<FJsonValue>& V : *Arr)
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			const TArray<TSharedPtr<FJsonValue>>& Mn = O->GetArrayField(TEXT("min"));
			const TArray<TSharedPtr<FJsonValue>>& Mx = O->GetArrayField(TEXT("max"));
			FApeBlock Blk;
			Blk.Bounds = FApeCoords::BoxToUE(Num(Mn, 0), Num(Mx, 0), Num(Mn, 2), Num(Mx, 2), Num(Mn, 1), Num(Mx, 1));
			FString Col; O->TryGetStringField(TEXT("color"), Col);
			Blk.Color = Hex(Col, FLinearColor(0.75f, 0.72f, 0.66f));
			O->TryGetBoolField(TEXT("measured"), Blk.bMeasured);
			Out.Blockout.Add(Blk);
		}
	}
	if (Root->TryGetArrayField(TEXT("npcSpawns"), Arr))
	{
		for (const TSharedPtr<FJsonValue>& V : *Arr)
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			FApeNpcSpawn S;
			S.NpcId = FName(O->GetStringField(TEXT("id")));
			S.Location = FApeCoords::ToUE2D(O->GetNumberField(TEXT("x")), O->GetNumberField(TEXT("z")));
			Out.NpcSpawns.Add(S);
		}
	}
	if (Root->TryGetArrayField(TEXT("interactables"), Arr))
	{
		for (const TSharedPtr<FJsonValue>& V : *Arr)
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			FApeInteractable I;
			I.Location = FApeCoords::ToUE2D(O->GetNumberField(TEXT("x")), O->GetNumberField(TEXT("z")));
			double R = 1.5; O->TryGetNumberField(TEXT("r"), R);
			I.RadiusCm = R * FApeCoords::MetresToCm;
			O->TryGetStringField(TEXT("label"), I.Label);
			FString S;
			if (O->TryGetStringField(TEXT("npc"), S)) I.NpcId = FName(*S);
			O->TryGetStringField(TEXT("venue"), I.Venue);
			Out.Interactables.Add(I);
		}
	}
	if (Root->TryGetArrayField(TEXT("missions"), Arr)) for (const TSharedPtr<FJsonValue>& V : *Arr) Out.MissionIds.Add(FName(V->AsString()));
	if (Root->TryGetArrayField(TEXT("homes"), Arr)) for (const TSharedPtr<FJsonValue>& V : *Arr) Out.HomeIds.Add(FName(V->AsString()));

	const TSharedPtr<FJsonObject>* Surface = nullptr;
	if (Root->TryGetObjectField(TEXT("surface"), Surface))
	{
		const TArray<TSharedPtr<FJsonValue>>& Origin = (*Surface)->GetArrayField(TEXT("origin"));
		Out.SurfaceOrigin = FVector2D(Num(Origin, 0), Num(Origin, 1));
		Out.SurfaceStep = (*Surface)->GetNumberField(TEXT("step"));
		const TArray<TSharedPtr<FJsonValue>>& Rows = (*Surface)->GetArrayField(TEXT("rows"));
		for (const TSharedPtr<FJsonValue>& Row : Rows)
		{
			const TArray<TSharedPtr<FJsonValue>>& Cells = Row->AsArray();
			Out.SurfaceCols = Cells.Num();
			for (const TSharedPtr<FJsonValue>& C : Cells) Out.SurfaceHeights.Add(C->AsNumber());
		}
	}
	return true;
}

bool UApeSharedContentSubsystem::LoadWorld(FName WorldId, FApeWorldData& OutWorld)
{
	if (const FApeWorldData* Cached = WorldCache.Find(WorldId)) { OutWorld = *Cached; return true; }
	if (ContentDir.IsEmpty()) return false;
	FString Text;
	const FString Path = ContentDir / TEXT("worlds") / (WorldId.ToString() + TEXT(".json"));
	if (!FFileHelper::LoadFileToString(Text, *Path))
	{
		UE_LOG(LogApeShared, Error, TEXT("World file not found: %s"), *Path);
		return false;
	}
	FString Error;
	if (!ParseWorldJson(Text, OutWorld, Error))
	{
		UE_LOG(LogApeShared, Error, TEXT("World %s: %s"), *WorldId.ToString(), *Error);
		return false;
	}
	UE_LOG(LogApeShared, Log, TEXT("World %s: %d places, %d blocks, %d roads, %d NPC spawns"),
		*WorldId.ToString(), OutWorld.Places.Num(), OutWorld.Blockout.Num(), OutWorld.Roads.Num(), OutWorld.NpcSpawns.Num());
	WorldCache.Add(WorldId, OutWorld);
	return true;
}

bool UApeSharedContentSubsystem::FindNpc(FName NpcId, FApeNpcDef& Out) const
{
	if (const FApeNpcDef* D = Npcs.Find(NpcId)) { Out = *D; return true; }
	return false;
}

TArray<FApeMissionDef> UApeSharedContentSubsystem::GetMissionsForWorld(FName WorldId) const
{
	return Missions.FilterByPredicate([WorldId](const FApeMissionDef& M) { return M.WorldId == WorldId; });
}

TArray<FApeHomeDef> UApeSharedContentSubsystem::GetHomesForWorld(FName WorldId) const
{
	return Homes.FilterByPredicate([WorldId](const FApeHomeDef& H) { return H.WorldId == WorldId; });
}

bool UApeSharedContentSubsystem::FindHome(FName HomeId, FApeHomeDef& Out) const
{
	if (const FApeHomeDef* H = Homes.FindByPredicate([HomeId](const FApeHomeDef& X) { return X.Id == HomeId; })) { Out = *H; return true; }
	return false;
}
