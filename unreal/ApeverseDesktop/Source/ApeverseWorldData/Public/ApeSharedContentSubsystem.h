#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "ApeSharedTypes.h"
#include "ApeSharedContentSubsystem.generated.h"

/**
 * Loads the apeverse-shared/1 export (written by tools/desktop/export_shared.mjs from the browser
 * game) so both editions share worlds, NPCs, missions, homes, items and vehicles.
 *
 * Search order for the export folder:
 *   1. -ApeShared=<dir> on the command line
 *   2. <Project>/Content/SharedContent            (staged copy, used by packaged builds)
 *   3. <Project>/../../shared/export              (the repo checkout, used while developing)
 */
UCLASS()
class APEVERSEWORLDDATA_API UApeSharedContentSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Shared")
	bool IsLoaded() const { return bLoaded; }

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Shared")
	FString GetSourceCommit() const { return SourceCommit; }

	/** Loads (and caches) worlds/<WorldId>.json. Returns false if missing or invalid. */
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Shared")
	bool LoadWorld(FName WorldId, FApeWorldData& OutWorld);

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Shared")
	bool FindNpc(FName NpcId, FApeNpcDef& Out) const;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Shared")
	TArray<FApeMissionDef> GetMissionsForWorld(FName WorldId) const;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Shared")
	TArray<FApeHomeDef> GetHomesForWorld(FName WorldId) const;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Shared")
	bool FindHome(FName HomeId, FApeHomeDef& Out) const;

	const TMap<FName, FApeVehicleKind>& GetVehicleKinds() const { return VehicleKinds; }
	const TMap<FName, FApeItemDef>& GetItems() const { return Items; }
	const FString& GetContentDir() const { return ContentDir; }

	/** Parses one world file; exposed for tests and tools. */
	static bool ParseWorldJson(const FString& Json, FApeWorldData& Out, FString& OutError);

private:
	bool LoadCatalogs();
	FString ResolveContentDir() const;

	bool bLoaded = false;
	FString ContentDir;
	FString SourceCommit;
	TMap<FName, FApeNpcDef> Npcs;
	TArray<FApeMissionDef> Missions;
	TArray<FApeHomeDef> Homes;
	TMap<FName, FApeVehicleKind> VehicleKinds;
	TMap<FName, FApeItemDef> Items;
	TMap<FName, FApeWorldData> WorldCache;
};
