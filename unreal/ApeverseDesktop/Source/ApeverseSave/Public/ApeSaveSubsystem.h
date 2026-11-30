#pragma once

#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "ApeEconomySubsystem.h"
#include "ApeSaveSubsystem.generated.h"

UCLASS()
class APEVERSESAVE_API UApeSaveGame : public USaveGame
{
	GENERATED_BODY()
public:
	/** Bump when the layout changes; LoadGame migrates older versions. */
	UPROPERTY(SaveGame) int32 Version = 1;
	UPROPERTY(SaveGame) FString PlayerName;
	UPROPERTY(SaveGame) FName WorldId = TEXT("chiang_mai");
	UPROPERTY(SaveGame) FTransform PlayerTransform;
	UPROPERTY(SaveGame) float TimeOfDayMinutes = 600.f;
	UPROPERTY(SaveGame) int32 Money = 120;
	UPROPERTY(SaveGame) int32 Day = 1;
	UPROPERTY(SaveGame) TArray<FApeTransaction> Ledger;
	UPROPERTY(SaveGame) TArray<FApeTenancy> Homes;
	UPROPERTY(SaveGame) TArray<FApeBusinessState> Businesses;
	UPROPERTY(SaveGame) TArray<FName> CompletedMissions;
	UPROPERTY(SaveGame) FString GraphicsPreset = TEXT("Laptop");
	/** The character look as the browser stores it (AV.S.me JSON), so outfits carry across. */
	UPROPERTY(SaveGame) FString LookJson;
	UPROPERTY(SaveGame) FDateTime SavedAt;
};

/**
 * Desktop saves live in Unreal's own SaveGames folder (slot "Apeverse_<n>"). They never read or
 * write the browser game's saves. ImportBrowserSave() copies a browser "Export save" JSON file into
 * a new desktop slot, read-only on the source file.
 */
UCLASS()
class APEVERSESAVE_API UApeSaveSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Save") bool SaveToSlot(int32 Slot);
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Save") bool LoadFromSlot(int32 Slot);
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Save") bool ImportBrowserSave(const FString& JsonFilePath, int32 TargetSlot);

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Save") UApeSaveGame* GetCurrent() const { return Current; }

	static FString SlotName(int32 Slot) { return FString::Printf(TEXT("Apeverse_%d"), Slot); }

private:
	UPROPERTY(Transient) TObjectPtr<UApeSaveGame> Current;
};
