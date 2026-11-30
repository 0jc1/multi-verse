#include "ApeSaveSubsystem.h"
#include "Kismet/GameplayStatics.h"
#include "Engine/GameInstance.h"
#include "Misc/FileHelper.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeSave, Log, All);

void UApeSaveSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Collection.InitializeDependency<UApeEconomySubsystem>();
	Super::Initialize(Collection);
	Current = Cast<UApeSaveGame>(UGameplayStatics::CreateSaveGameObject(UApeSaveGame::StaticClass()));
}

bool UApeSaveSubsystem::SaveToSlot(int32 Slot)
{
	if (!Current) return false;
	if (const UApeEconomySubsystem* Eco = GetGameInstance()->GetSubsystem<UApeEconomySubsystem>())
	{
		Eco->ExportState(Current->Money, Current->Day, Current->Ledger, Current->Homes, Current->Businesses);
	}
	Current->SavedAt = FDateTime::UtcNow();
	const bool bOk = UGameplayStatics::SaveGameToSlot(Current, SlotName(Slot), 0);
	UE_LOG(LogApeSave, Log, TEXT("Save slot %d: %s"), Slot, bOk ? TEXT("ok") : TEXT("FAILED"));
	return bOk;
}

bool UApeSaveSubsystem::LoadFromSlot(int32 Slot)
{
	if (!UGameplayStatics::DoesSaveGameExist(SlotName(Slot), 0)) return false;
	UApeSaveGame* Loaded = Cast<UApeSaveGame>(UGameplayStatics::LoadGameFromSlot(SlotName(Slot), 0));
	if (!Loaded) return false;
	/* Version migrations go here (Loaded->Version < 1 ...). */
	Current = Loaded;
	if (UApeEconomySubsystem* Eco = GetGameInstance()->GetSubsystem<UApeEconomySubsystem>())
	{
		Eco->ImportState(Current->Money, Current->Day, Current->Ledger, Current->Homes, Current->Businesses);
	}
	return true;
}

bool UApeSaveSubsystem::ImportBrowserSave(const FString& JsonFilePath, int32 TargetSlot)
{
	FString Text;
	if (!FFileHelper::LoadFileToString(Text, *JsonFilePath)) return false;
	TSharedPtr<FJsonObject> Root;
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid()) return false;
	/* The browser's export wraps the state as {S: {...}} or is the state itself. */
	const TSharedPtr<FJsonObject>* Inner = nullptr;
	const TSharedPtr<FJsonObject> S = Root->TryGetObjectField(TEXT("S"), Inner) ? *Inner : Root;

	UApeSaveGame* Save = Cast<UApeSaveGame>(UGameplayStatics::CreateSaveGameObject(UApeSaveGame::StaticClass()));
	S->TryGetStringField(TEXT("name"), Save->PlayerName);
	FString World;
	if (S->TryGetStringField(TEXT("world"), World)) Save->WorldId = FName(*World);
	S->TryGetNumberField(TEXT("money"), Save->Money);
	S->TryGetNumberField(TEXT("day"), Save->Day);
	double Time = 600; if (S->TryGetNumberField(TEXT("time"), Time)) Save->TimeOfDayMinutes = Time;
	const TSharedPtr<FJsonObject>* Me = nullptr;
	if (S->TryGetObjectField(TEXT("me"), Me))
	{
		const TSharedRef<TJsonWriter<>> W = TJsonWriterFactory<>::Create(&Save->LookJson);
		FJsonSerializer::Serialize((*Me).ToSharedRef(), W);
	}
	const TSharedPtr<FJsonObject>* Homes = nullptr;
	if (S->TryGetObjectField(TEXT("homes"), Homes))
	{
		for (const auto& Pair : (*Homes)->Values)
		{
			FApeTenancy T; T.HomeId = FName(*Pair.Key);
			if (Pair.Value->Type == EJson::Object) Pair.Value->AsObject()->TryGetBoolField(TEXT("owned"), T.bOwned);
			T.PaidUntilDay = Save->Day + 7;
			Save->Homes.Add(T);
		}
	}
	Save->SavedAt = FDateTime::UtcNow();
	const bool bOk = UGameplayStatics::SaveGameToSlot(Save, SlotName(TargetSlot), 0);
	UE_LOG(LogApeSave, Log, TEXT("Imported browser save %s -> slot %d (%s)"), *JsonFilePath, TargetSlot, bOk ? TEXT("ok") : TEXT("FAILED"));
	return bOk;
}
