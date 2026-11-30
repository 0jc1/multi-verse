#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "ApeEconomySubsystem.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FApeMoneyChanged, int32, NewBalance, int32, Delta);

/** One ledger line (the browser's AV.txn equivalent). */
USTRUCT(BlueprintType)
struct APEVERSEECONOMY_API FApeTransaction
{
	GENERATED_BODY()
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 Day = 0;
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 Amount = 0;
	UPROPERTY(SaveGame, BlueprintReadOnly) FString Reason;
};

/** A home the player rents or owns. */
USTRUCT(BlueprintType)
struct APEVERSEECONOMY_API FApeTenancy
{
	GENERATED_BODY()
	UPROPERTY(SaveGame, BlueprintReadOnly) FName HomeId;
	UPROPERTY(SaveGame, BlueprintReadOnly) bool bOwned = false;
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 PaidUntilDay = 0;
};

/** A business the player runs (rent, stock, daily takings). */
USTRUCT(BlueprintType)
struct APEVERSEECONOMY_API FApeBusinessState
{
	GENERATED_BODY()
	UPROPERTY(SaveGame, BlueprintReadOnly) FName BusinessId;
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 Stock = 0;
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 Price = 0;
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 Footfall = 5;
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 PaidUntilDay = 0;
	UPROPERTY(SaveGame, BlueprintReadOnly) int32 LifetimeTakings = 0;
};

/**
 * Wallet, ledger, homes and businesses. Prices and homes come from the shared catalogue so the
 * desktop economy matches the browser's (credits, rent per N days, footfall-driven takings).
 * Time advances through AdvanceDay(), called by the game clock.
 */
UCLASS()
class APEVERSEECONOMY_API UApeEconomySubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	UPROPERTY(BlueprintAssignable) FApeMoneyChanged OnMoneyChanged;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") int32 GetMoney() const { return Money; }
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") int32 GetDay() const { return Day; }

	/** Adds (or with a negative amount, spends) credits. Spending fails if the balance is short. */
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") bool Transact(int32 Amount, const FString& Reason);

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") bool RentHome(FName HomeId);
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") bool BuyHome(FName HomeId);
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") bool HasHome(FName HomeId) const;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") bool StartBusiness(FName BusinessId, int32 Rent, int32 RentDays, int32 Footfall, int32 UnitPrice);
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") bool Restock(FName BusinessId, int32 Units, int32 UnitCost);

	/** Daily tick: rent falls due, businesses sell to footfall. Returns the day's net. */
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Economy") int32 AdvanceDay();

	const TArray<FApeTransaction>& GetLedger() const { return Ledger; }

	/** Save integration (ApeverseSave). */
	void ExportState(int32& OutMoney, int32& OutDay, TArray<FApeTransaction>& OutLedger, TArray<FApeTenancy>& OutHomes, TArray<FApeBusinessState>& OutBiz) const;
	void ImportState(int32 InMoney, int32 InDay, const TArray<FApeTransaction>& InLedger, const TArray<FApeTenancy>& InHomes, const TArray<FApeBusinessState>& InBiz);

	/** Deterministic seed for daily sales (tests and replays). */
	int32 SalesSeed = 1337;

private:
	bool LookupHome(FName HomeId, int32& OutRent, int32& OutDays, int32& OutPrice) const;

	int32 Money = 120; /* the browser's new-game balance (AV.fresh) */
	int32 Day = 1;
	TArray<FApeTransaction> Ledger;
	TArray<FApeTenancy> Homes;
	TArray<FApeBusinessState> Businesses;
};
