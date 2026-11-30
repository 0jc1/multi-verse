#include "ApeGraphicsPresets.h"
#include "GameFramework/GameUserSettings.h"
#include "HAL/IConsoleManager.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Engine/Engine.h"

DEFINE_LOG_CATEGORY_STATIC(LogApeGfx, Log, All);

namespace
{
	const TCHAR* Section = TEXT("Apeverse");
	const TCHAR* Key = TEXT("GraphicsPreset");
}

FString UApeGraphicsPresets::PresetName(EApeGraphicsPreset P)
{
	switch (P)
	{
	case EApeGraphicsPreset::Laptop: return TEXT("Laptop");
	case EApeGraphicsPreset::Medium: return TEXT("Medium");
	case EApeGraphicsPreset::High: return TEXT("High");
	case EApeGraphicsPreset::Ultra: return TEXT("Ultra");
	default: return TEXT("Cinematic");
	}
}

bool UApeGraphicsPresets::ParsePreset(const FString& S, EApeGraphicsPreset& Out)
{
	for (int32 i = 0; i <= static_cast<int32>(EApeGraphicsPreset::Cinematic); ++i)
	{
		const EApeGraphicsPreset P = static_cast<EApeGraphicsPreset>(i);
		if (PresetName(P).Equals(S, ESearchCase::IgnoreCase)) { Out = P; return true; }
	}
	return false;
}

EApeGraphicsPreset UApeGraphicsPresets::DetectPreset()
{
	const FString Brand = FPlatformMisc::GetPrimaryGPUBrand();
	const bool bIntegrated = Brand.Contains(TEXT("Iris")) || Brand.Contains(TEXT("UHD")) || Brand.Contains(TEXT("Intel(R) Graphics"))
		|| Brand.Contains(TEXT("Radeon(TM) Graphics")) || Brand.Contains(TEXT("Vega"));
	UE_LOG(LogApeGfx, Log, TEXT("GPU '%s' -> %s"), *Brand, bIntegrated ? TEXT("Laptop") : TEXT("Medium"));
	return bIntegrated ? EApeGraphicsPreset::Laptop : EApeGraphicsPreset::Medium;
}

void UApeGraphicsPresets::SetCVar(const TCHAR* Name, int32 Value)
{
	if (IConsoleVariable* V = IConsoleManager::Get().FindConsoleVariable(Name)) V->Set(Value, ECVF_SetByGameSetting);
	else UE_LOG(LogApeGfx, Verbose, TEXT("cvar %s not present in this engine version"), Name);
}

void UApeGraphicsPresets::SetCVar(const TCHAR* Name, float Value)
{
	if (IConsoleVariable* V = IConsoleManager::Get().FindConsoleVariable(Name)) V->Set(Value, ECVF_SetByGameSetting);
}

void UApeGraphicsPresets::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);
	EApeGraphicsPreset P = DetectPreset();
	FString Saved, Arg;
	if (GConfig && GConfig->GetString(Section, Key, Saved, GGameUserSettingsIni)) ParsePreset(Saved, P);
	if (FParse::Value(FCommandLine::Get(), TEXT("ApePreset="), Arg)) ParsePreset(Arg, P); /* -ApePreset=Ultra */
	ApplyPreset(P, false);

	PresetCommand = IConsoleManager::Get().RegisterConsoleCommand(TEXT("ape.Preset"),
		TEXT("ape.Preset Laptop|Medium|High|Ultra|Cinematic"),
		FConsoleCommandWithArgsDelegate::CreateWeakLambda(this, [this](const TArray<FString>& Args)
		{
			EApeGraphicsPreset Want;
			if (Args.Num() > 0 && ParsePreset(Args[0], Want)) ApplyPreset(Want);
			else UE_LOG(LogApeGfx, Display, TEXT("Graphics preset: %s"), *PresetName(Current));
		}), ECVF_Default);
}

void UApeGraphicsPresets::Deinitialize()
{
	if (PresetCommand) { IConsoleManager::Get().UnregisterConsoleObject(PresetCommand); PresetCommand = nullptr; }
	Super::Deinitialize();
}

void UApeGraphicsPresets::CyclePreset()
{
	ApplyPreset(static_cast<EApeGraphicsPreset>((static_cast<int32>(Current) + 1) % 5));
}

void UApeGraphicsPresets::ApplyPreset(EApeGraphicsPreset Preset, bool bSave)
{
	Current = Preset;
	int32 Overall = 1, ScreenPct = 67, GI = 0, Refl = 2, VSM = 0, Nanite = 0, Clouds = 0, HWRT = 0, MotionBlur = 0, SSAO = 1;
	switch (Preset)
	{
	case EApeGraphicsPreset::Laptop:    Overall = 1; ScreenPct = 67;  GI = 0; Refl = 2; VSM = 0; Nanite = 0; Clouds = 0; break;
	case EApeGraphicsPreset::Medium:    Overall = 2; ScreenPct = 75;  GI = 1; Refl = 1; VSM = 1; Nanite = 1; Clouds = 1; break;
	case EApeGraphicsPreset::High:      Overall = 3; ScreenPct = 85;  GI = 1; Refl = 1; VSM = 1; Nanite = 1; Clouds = 1; break;
	case EApeGraphicsPreset::Ultra:     Overall = 3; ScreenPct = 100; GI = 1; Refl = 1; VSM = 1; Nanite = 1; Clouds = 1; HWRT = 1; break;
	case EApeGraphicsPreset::Cinematic: Overall = 4; ScreenPct = 100; GI = 1; Refl = 1; VSM = 1; Nanite = 1; Clouds = 1; HWRT = 1; MotionBlur = 3; break;
	}

	if (UGameUserSettings* S = GEngine ? GEngine->GetGameUserSettings() : nullptr)
	{
		S->SetOverallScalabilityLevel(Overall);
		S->ApplyNonResolutionSettings();
	}
	/* Renderer features (DefaultEngine.ini enables Lumen/VSM/Nanite support; presets switch them at run time). */
	SetCVar(TEXT("r.DynamicGlobalIlluminationMethod"), GI);  /* 0 none, 1 Lumen */
	SetCVar(TEXT("r.ReflectionMethod"), Refl);                /* 1 Lumen, 2 screen space */
	SetCVar(TEXT("r.Shadow.Virtual.Enable"), VSM);
	SetCVar(TEXT("r.Nanite"), Nanite);                        /* 0 draws the fallback meshes */
	SetCVar(TEXT("r.Lumen.HardwareRayTracing"), HWRT);        /* ignored when the GPU has no RT */
	SetCVar(TEXT("r.AntiAliasingMethod"), 4);                 /* TSR */
	SetCVar(TEXT("r.ScreenPercentage"), static_cast<float>(ScreenPct));
	SetCVar(TEXT("r.AmbientOcclusionLevels"), SSAO ? -1 : 0);
	SetCVar(TEXT("r.MotionBlurQuality"), MotionBlur);
	SetCVar(TEXT("r.VolumetricCloud"), Clouds);
	SetCVar(TEXT("r.VolumetricFog"), Preset == EApeGraphicsPreset::Laptop ? 0 : 1);

	if (bSave && GConfig)
	{
		GConfig->SetString(Section, Key, *PresetName(Preset), GGameUserSettingsIni);
		GConfig->Flush(false, GGameUserSettingsIni);
	}
	UE_LOG(LogApeGfx, Log, TEXT("Graphics preset %s (scalability %d, %d%% + TSR, Lumen %s, VSM %s, Nanite %s)"),
		*PresetName(Preset), Overall, ScreenPct, GI ? TEXT("on") : TEXT("off"), VSM ? TEXT("on") : TEXT("off"), Nanite ? TEXT("on") : TEXT("off"));
}
