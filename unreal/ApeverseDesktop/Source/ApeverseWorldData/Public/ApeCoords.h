#pragma once

#include "CoreMinimal.h"

/**
 * Browser frame  : metres, right-handed, +Y up, yaw 0 faces -Z, forward = (-sin yaw, 0, -cos yaw).
 * Unreal frame   : centimetres, left-handed, +Z up, +X forward.
 *
 *   UE.X = -z * 100,  UE.Y = x * 100,  UE.Z = y * 100,  UE yaw(deg) = -yaw(rad) * 180/pi
 *
 * The axis swap has determinant -1 (right -> left handed), so layouts are not mirrored.
 * Every conversion in the project goes through here (see shared/README.md).
 */
struct APEVERSEWORLDDATA_API FApeCoords
{
	static constexpr double MetresToCm = 100.0;

	static FORCEINLINE FVector ToUE(double X, double Y, double Z)
	{
		return FVector(-Z * MetresToCm, X * MetresToCm, Y * MetresToCm);
	}

	/** Ground-plane point (browser x, z) at browser height y. */
	static FORCEINLINE FVector ToUE2D(double X, double Z, double Y = 0.0) { return ToUE(X, Y, Z); }

	static FORCEINLINE FVector2D ToBrowser2D(const FVector& UE) { return FVector2D(UE.Y / MetresToCm, -UE.X / MetresToCm); }

	static FORCEINLINE float YawToUE(double BrowserYawRad) { return static_cast<float>(-FMath::RadiansToDegrees(BrowserYawRad)); }

	/** Collider box [minX, maxX, minZ, maxZ] (+ heights) -> UE axis-aligned box. */
	static FORCEINLINE FBox BoxToUE(double MinX, double MaxX, double MinZ, double MaxZ, double MinY, double MaxY)
	{
		return FBox(FVector(-MaxZ * MetresToCm, MinX * MetresToCm, MinY * MetresToCm),
		            FVector(-MinZ * MetresToCm, MaxX * MetresToCm, MaxY * MetresToCm));
	}
};
