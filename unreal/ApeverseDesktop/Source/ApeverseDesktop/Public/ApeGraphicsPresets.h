#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
class IConsoleObject;

#include "ApeGraphicsPresets.generated.h"

/**
 * Laptop    : Intel Iris Xe class. No Lumen (sky light + SSAO), no Virtual Shadow Maps (cascaded
 *             shadows), Nanite off (fallback meshes), 67 % resolution + TSR, no volumetric clouds.
 * Medium    : Lumen GI + reflections at scalability High, VSM on, 75 % + TSR.  (~GTX 1660 / RTX 3050)
 * High      : Epic scalability, 85 % + TSR.                                      (~RTX 3060 / 4060)
 * Ultra     : Epic + native resolution + hardware ray-traced Lumen when available. (~RTX 4070+)
 * Cinematic : Cinematic scalability, for screenshots and trailers, not real-time play.
 */
UENUM(BlueprintType)
enum class EApeGraphicsPreset : uint8 { Laptop, Medium, High, Ultra, Cinematic };

UCLASS()
class APEVERSEDESKTOP_API UApeGraphicsPresets : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;
	virtual void Deinitialize() override;

	UFUNCTION(BlueprintCallable, Category = "Apeverse|Graphics") void ApplyPreset(EApeGraphicsPreset Preset, bool bSave = true);
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Graphics") EApeGraphicsPreset GetPreset() const { return Current; }
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Graphics") void CyclePreset();

	/** Best guess from the GPU: integrated Intel/AMD graphics -> Laptop, otherwise Medium. */
	UFUNCTION(BlueprintCallable, Category = "Apeverse|Graphics") static EApeGraphicsPreset DetectPreset();

	static FString PresetName(EApeGraphicsPreset P);
	static bool ParsePreset(const FString& S, EApeGraphicsPreset& Out);

private:
	static void SetCVar(const TCHAR* Name, int32 Value);
	static void SetCVar(const TCHAR* Name, float Value);

	EApeGraphicsPreset Current = EApeGraphicsPreset::Laptop;
	IConsoleObject* PresetCommand = nullptr;
};
