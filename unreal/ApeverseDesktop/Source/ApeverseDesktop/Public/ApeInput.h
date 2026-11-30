#pragma once

#include "CoreMinimal.h"
#include "InputAction.h"
#include "InputMappingContext.h"
#include "InputModifiers.h"

/**
 * Enhanced Input built in code, so the project runs before anyone authors input assets.
 * Designers can later replace these with .uasset actions without touching gameplay code.
 */
struct FApeInput
{
	static UInputAction* Action(UObject* Outer, const TCHAR* Name, EInputActionValueType Type)
	{
		UInputAction* A = NewObject<UInputAction>(Outer, FName(Name));
		A->ValueType = Type;
		return A;
	}

	/** Maps Key to Action. Swizzle moves a 1-D key onto Y (for WASD forward/back); Negate flips it. */
	static void Map(UObject* Outer, UInputMappingContext* Ctx, UInputAction* Action, const FKey& Key, bool bNegate = false, bool bSwizzle = false)
	{
		FEnhancedActionKeyMapping& M = Ctx->MapKey(Action, Key);
		if (bSwizzle) M.Modifiers.Add(NewObject<UInputModifierSwizzleAxis>(Outer));
		if (bNegate) M.Modifiers.Add(NewObject<UInputModifierNegate>(Outer));
	}

	/** WASD + left stick onto a 2-D action (X = right, Y = forward). */
	static void MapMove(UObject* Outer, UInputMappingContext* Ctx, UInputAction* Move)
	{
		Map(Outer, Ctx, Move, EKeys::W, false, true);
		Map(Outer, Ctx, Move, EKeys::S, true, true);
		Map(Outer, Ctx, Move, EKeys::D);
		Map(Outer, Ctx, Move, EKeys::A, true);
		Map(Outer, Ctx, Move, EKeys::Gamepad_Left2D);
	}
};
