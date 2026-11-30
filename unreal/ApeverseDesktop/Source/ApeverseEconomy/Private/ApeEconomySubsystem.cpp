#include "ApeEconomySubsystem.h"
#include "ApeSharedContentSubsystem.h"
#include "Engine/GameInstance.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeEconomy, Log, All);

bool UApeEconomySubsystem::Transact(int32 Amount, const FString& Reason)
{
	if (Amount < 0 && Money + Amount < 0) return false;
	Money += Amount;
	FApeTransaction T;
	T.Day = Day; T.Amount = Amount; T.Reason = Reason;
	Ledger.Add(T);
	if (Ledger.Num() > 500) Ledger.RemoveAt(0, Ledger.Num() - 500);
	OnMoneyChanged.Broadcast(Money, Amount);
	return true;
}

bool UApeEconomySubsystem::LookupHome(FName HomeId, int32& OutRent, int32& OutDays, int32& OutPrice) const
{
	const UApeSharedContentSubsystem* Shared = GetGameInstance()->GetSubsystem<UApeSharedContentSubsystem>();
	FApeHomeDef Home;
	if (!Shared || !Shared->FindHome(HomeId, Home)) return false;
	OutRent = Home.Rent; OutDays = FMath::Max(1, Home.RentDays); OutPrice = Home.Price;
	return true;
}

bool UApeEconomySubsystem::HasHome(FName HomeId) const
{
	return Homes.ContainsByPredicate([HomeId](const FApeTenancy& T) { return T.HomeId == HomeId; });
}

bool UApeEconomySubsystem::RentHome(FName HomeId)
{
	int32 Rent = 0, Days = 7, Price = 0;
	if (!LookupHome(HomeId, Rent, Days, Price) || Rent <= 0) return false;
	if (!Transact(-Rent, FString::Printf(TEXT("Rent %s"), *HomeId.ToString()))) return false;
	FApeTenancy* T = Homes.FindByPredicate([HomeId](const FApeTenancy& X) { return X.HomeId == HomeId; });
	if (!T) { T = &Homes.AddDefaulted_GetRef(); T->HomeId = HomeId; T->PaidUntilDay = Day; }
	T->PaidUntilDay = FMath::Max(T->PaidUntilDay, Day) + Days;
	return true;
}

bool UApeEconomySubsystem::BuyHome(FName HomeId)
{
	int32 Rent = 0, Days = 7, Price = 0;
	if (!LookupHome(HomeId, Rent, Days, Price) || Price <= 0) return false;
	if (!Transact(-Price, FString::Printf(TEXT("Buy %s"), *HomeId.ToString()))) return false;
	FApeTenancy* T = Homes.FindByPredicate([HomeId](const FApeTenancy& X) { return X.HomeId == HomeId; });
	if (!T) { T = &Homes.AddDefaulted_GetRef(); T->HomeId = HomeId; }
	T->bOwned = true;
	return true;
}

bool UApeEconomySubsystem::StartBusiness(FName BusinessId, int32 Rent, int32 RentDays, int32 Footfall, int32 UnitPrice)
{
	if (Businesses.ContainsByPredicate([BusinessId](const FApeBusinessState& B) { return B.BusinessId == BusinessId; })) return false;
	if (!Transact(-Rent, FString::Printf(TEXT("Lease %s"), *BusinessId.ToString()))) return false;
	FApeBusinessState& B = Businesses.AddDefaulted_GetRef();
	B.BusinessId = BusinessId; B.Footfall = Footfall; B.Price = UnitPrice; B.PaidUntilDay = Day + FMath::Max(1, RentDays);
	return true;
}

bool UApeEconomySubsystem::Restock(FName BusinessId, int32 Units, int32 UnitCost)
{
	FApeBusinessState* B = Businesses.FindByPredicate([BusinessId](const FApeBusinessState& X) { return X.BusinessId == BusinessId; });
	if (!B || Units <= 0) return false;
	if (!Transact(-Units * UnitCost, FString::Printf(TEXT("Stock %s"), *BusinessId.ToString()))) return false;
	B->Stock += Units;
	return true;
}

int32 UApeEconomySubsystem::AdvanceDay()
{
	++Day;
	int32 Net = 0;
	FRandomStream Rng(SalesSeed + Day);
	for (FApeBusinessState& B : Businesses)
	{
		/* Footfall 1..10 -> roughly 1..20 sales a day, capped by stock. */
		const int32 Demand = FMath::Max(0, FMath::RoundToInt(B.Footfall * 2.f * Rng.FRandRange(0.5f, 1.2f)));
		const int32 Sold = FMath::Min(Demand, B.Stock);
		B.Stock -= Sold;
		const int32 Takings = Sold * B.Price;
		B.LifetimeTakings += Takings;
		if (Takings > 0) { Transact(Takings, FString::Printf(TEXT("Takings %s"), *B.BusinessId.ToString())); Net += Takings; }
	}
	for (const FApeTenancy& T : Homes)
	{
		if (!T.bOwned && T.PaidUntilDay < Day)
		{
			UE_LOG(LogApeEconomy, Log, TEXT("Rent overdue for %s"), *T.HomeId.ToString());
		}
	}
	return Net;
}

void UApeEconomySubsystem::ExportState(int32& OutMoney, int32& OutDay, TArray<FApeTransaction>& OutLedger, TArray<FApeTenancy>& OutHomes, TArray<FApeBusinessState>& OutBiz) const
{
	OutMoney = Money; OutDay = Day; OutLedger = Ledger; OutHomes = Homes; OutBiz = Businesses;
}

void UApeEconomySubsystem::ImportState(int32 InMoney, int32 InDay, const TArray<FApeTransaction>& InLedger, const TArray<FApeTenancy>& InHomes, const TArray<FApeBusinessState>& InBiz)
{
	Money = InMoney; Day = FMath::Max(1, InDay); Ledger = InLedger; Homes = InHomes; Businesses = InBiz;
	OnMoneyChanged.Broadcast(Money, 0);
}
