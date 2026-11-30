# Apeverse Desktop: build instructions (Windows 11)

Paths assume the owner's laptop. The project is `unreal\ApeverseDesktop\ApeverseDesktop.uproject` in the worktree:

```
C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-desktop-unreal-wt
```

## What is installed today (checked 2026-11-30)

| Tool | Status | Action |
|---|---|---|
| Unreal Engine 5.8 | ❌ not installed (no Epic folder, no launcher records) | Steps 1–2 |
| Epic Games Launcher | ❌ not installed | Step 1 |
| Visual Studio 2022 + Game development with C++ | ❌ not installed (no `vswhere`) | Step 3 |
| Blender | ❌ not installed | Step 4 (optional until Milestone C) |
| Git | ✅ `C:\Program Files\Git` | none |
| Git LFS | ✅ 3.8.1 | Step 5 (one command) |
| Node.js | ✅ v26.13.1 (needs ≥ 22) | none: runs the shared-data exporter |
| Intel graphics driver | ⚠️ 31.0.101.4146, February 2023 | Step 0 |

Steps 0–4 are **downloads, sign-ins and licence acceptances**. Only the owner does them; Claude never signs in, accepts licences or buys anything. Everything listed here is free. The Unreal Engine EULA (royalty-free below a revenue threshold) is accepted by the owner in the launcher.

## Step 0: update the Intel graphics driver (~10 min, 1 GB)

1. Open https://www.intel.com/content/www/us/en/download-center/home.html and search for **"Intel Arc & Iris Xe Graphics - Windows"**.
   - Or use **Intel Driver & Support Assistant**, which detects the laptop.
2. Download the latest WHQL driver and run the installer (the express install is fine), then reboot.
3. Check it worked: in PowerShell run `Get-CimInstance Win32_VideoController | Select Name, DriverVersion`. The version should be newer than `31.0.101.4146`.
   - If HP's support page lists a newer HP-customised driver for the Spectre x360 16-f1xxx, that is also fine.

## Step 1: Epic Games Launcher (~5 min)

1. Open https://store.epicgames.com/download and download the Windows launcher (`EpicInstaller-*.msi`).
2. Install it with the defaults, then start it.
3. **Sign in with the owner's Epic account.** Use the same account as Fab / Quixel if one exists: Megascans entitlements are tied to it.

## Step 2: Unreal Engine 5.8 (~1–2 h download, ~55–70 GB)

1. In the launcher, go to **Unreal Engine → Library → Engine Versions → `+`**, and choose **5.8.x**, the latest hotfix.
2. Click **Options** before installing:
   - ✅ Core Components, ✅ Starter Content, ✅ Templates and Feature Packs.
   - ❌ **Editor symbols for debugging**: saves ~40 GB.
   - Target platforms: ✅ Windows only. ❌ Android, iOS, Linux, TVOS.
3. Install location: `C:\Program Files\Epic Games\UE_5.8` (the default).
4. Accept the Unreal Engine EULA when asked (owner).

## Step 3: Visual Studio 2022 Community + C++ game workload (~30 min, ~25–40 GB)

1. Open https://visualstudio.microsoft.com/downloads/, choose **Community 2022 → Free download**, and run `VisualStudioSetup.exe`.
   - Visual Studio Community is free for individuals.
   - If Epic's UE 5.8 release notes ("Platform SDK Upgrades") name a newer Visual Studio, use that version instead.
2. On the **Workloads** tab, tick **Game development with C++**.
3. On the right-hand panel (Installation details), also tick:
   - **Unreal Engine installer** and **IDE support for Unreal Engine**;
   - **MSVC v143 – VS 2022 C++ x64/x86 build tools (Latest)**;
   - **Windows 11 SDK (10.0.22621.0)** or newer;
   - **C++ profiling tools** (optional).
4. Install, then reboot.

## Step 4: Blender (optional until Milestone C, ~10 min, ~1 GB)

1. Open https://www.blender.org/download/ and get the current **LTS** Windows installer (`.msi`). Blender is free (GPL).
2. Install with the defaults. It is used for the ape character, the vehicles (tuk-tuk, scooter) and for cleaning Fab / CC0 meshes.

## Step 5: Git LFS for the Unreal assets (1 min)

Unreal assets are binary. `unreal\.gitattributes` already routes `*.uasset`, `*.umap`, `*.fbx` and similar files through LFS. Run this once:

```powershell
git lfs install
```

## Step 6: shared data from the browser game (2–8 min)

From the worktree root:

```powershell
cd "C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-desktop-unreal-wt"
node tools/desktop/export_shared.mjs --worlds all
node tools/desktop/validate_shared.mjs
powershell -ExecutionPolicy Bypass -File tools/desktop/sync_shared_to_unreal.ps1
```

- The first command loads the browser game's own scripts in Node (no browser, no GPU) and writes `shared/export`.
- The second must print `OK`.
- The third copies the export to `Content/SharedContent` for packaged builds.
- While developing in the editor, the project also reads `shared/export` directly.

## Step 7: open and build the project

1. Double-click `unreal\ApeverseDesktop\ApeverseDesktop.uproject`.
   - If Windows asks which engine to use, pick **5.8**.
2. When asked "*The following modules are missing or built with a different engine version… Would you like to rebuild them now?*", click **Yes**. The first C++ build takes about 5–10 min. The first shader compile takes 30–90 min on the Iris Xe.
   - If the build fails, right-click the `.uproject` and choose **Generate Visual Studio project files**.
   - Then open `ApeverseDesktop.sln`, pick **Development Editor | Win64**, and use **Build → Build Solution**. Send the first error lines to the next session.
3. In the editor, press **Play**. The empty Entry map turns into the Chiang Mai district: sky, block-out, streets, residents, traffic and parked cars, with you outside the Giant Hostel.
4. Controls:

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look |
| Shift | Run |
| Space | Jump |
| E | Talk |
| F | Drive / exit |
| F5 | Cycle the graphics preset |
| Gamepad | Supported |

   Console (`~`): `ape.Preset Laptop|Medium|High|Ultra|Cinematic`, `stat fps`, `stat unit`.
5. To run without the editor:

```powershell
& "C:\Program Files\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor.exe" "C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-desktop-unreal-wt\unreal\ApeverseDesktop\ApeverseDesktop.uproject" -game -windowed -ResX=1536 -ResY=864 -ApePreset=Laptop
```

## Step 8: Chaos vehicle (free Vehicle template content, ~15 min)

The asset-free arcade car works immediately. For the real Chaos-physics car:

1. Launcher → **Unreal Engine → Library → Launch 5.8** → **Games → Vehicle**, Blueprint, no starter content. Name it `VehicleDonor` (under `Documents\Unreal Projects`) and click **Create**.
2. In VehicleDonor's Content Browser, right-click `Content/VehicleTemplate` → **Migrate…** → select `unreal\ApeverseDesktop\Content` as the destination. Close VehicleDonor.
3. In ApeverseDesktop: **Content Browser → Add → Blueprint Class → All Classes → `ApeChaosCar`**. Save it as `Content/Apeverse/Vehicles/BP_ApeCar`.
4. Open BP_ApeCar and select the **Mesh** component:
   - Skeletal Mesh = the template's **SportsCar** mesh;
   - Anim Class = the template's SportsCar animation blueprint.
   - The wheel bone names (`Phys_Wheel_FL/FR/BL/BR`) are preset in C++. If the template's bones differ, edit them under Vehicle Movement → Wheel Setups.
5. In `unreal\ApeverseDesktop\Config\DefaultGame.ini`, uncomment `ChaosCarClass=/Game/Apeverse/Vehicles/BP_ApeCar.BP_ApeCar_C`. Press Play: the parked cars are now Chaos cars.

## Step 9: package a Windows build

**Platforms → Windows → Package Project** → choose an output folder outside the repo (for example `C:\ApeverseBuilds`). Run `ApeverseDesktop.exe`. The build's saves go to `%LOCALAPPDATA%\ApeverseDesktop\Saved\SaveGames`, separate from the browser game.

## Rules

- Commit as **"Apeverse local build"** and end messages with the `Co-Authored-By` trailer.
- Never commit `Binaries/`, `Intermediate/`, `Saved/`, `DerivedDataCache/` or `Content/SharedContent/` (ignored).
- Never merge `apeverse-desktop-unreal` into `main` or the browser branches.
- Serialise GPU-heavy runs (shader compiles, benchmarks) with the other agents via `%TEMP%\apeverse_gpu.lock`.
