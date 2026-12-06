import React from "react";
import {Composition} from "remotion";
import {KenapaKitaButuhTidur, TIDUR_FRAMES} from "./scenes/KenapaKitaButuhTidur";
import {DRAMA_FRAMES, ModusNontonDrama} from "./scenes/ModusNontonDrama";
import {FLANNAN_FRAMES, MisteriFlannan} from "./scenes/MisteriFlannan";
import {AYAH_FRAMES, AyahPulang} from "./scenes/AyahPulang";
import {IBU_FRAMES, PesanIbu} from "./scenes/PesanIbu";
import {BLACKHOLE_FRAMES, BlackHole} from "./scenes/BlackHole";
import {GAJI_FRAMES, GajiSama} from "./scenes/GajiSama";
import {PINTAR_FRAMES, PintarSaja} from "./scenes/PintarSaja";
import {BADUY_FRAMES, BaduyBadak} from "./scenes/BaduyBadak";
import {AsalQris, QRIS_FRAMES} from "./scenes/AsalQris";
import {DuaCaraUang, UANG_FRAMES} from "./scenes/DuaCaraUang";
import {DENDAM_FRAMES, DendamFilm} from "./scenes/DendamFilm";
import {AYAHSEPATU_FRAMES, AyahSepatu} from "./scenes/AyahSepatu";
import {TRANSFER_FRAMES, TransferRahasia} from "./scenes/TransferRahasia";
import {PARKIR_FRAMES, TukangParkir} from "./scenes/TukangParkir";
import {JEDA_FRAMES, JedaTigaPuluh} from "./scenes/JedaTigaPuluh";
import {JOBS_FRAMES, SteveJobsApple} from "./scenes/SteveJobsApple";
import {ROKET_FRAMES, RoketGagal} from "./scenes/RoketGagal";
import {BITCOIN_FRAMES, BitcoinNol} from "./scenes/BitcoinNol";
import {DEMO_FRAMES, KartunDemo} from "./scenes/KartunDemo";
import {TigaPilotDurian} from "./scenes/Durian";
import {HariTerakhir} from "./scenes/HariTerakhir";
import {FRAMES as HARI_FRAMES} from "./scenes/hariterakhirTiming";
import {LeverageBitcoin} from "./scenes/Leverage";
import {FRAMES as LEVERAGE_FRAMES} from "./scenes/leverageTiming";
import {PancakePertama} from "./scenes/Pancake";
import {FRAMES as PANCAKE_FRAMES} from "./scenes/pancakeTiming";
import {PenumpangTerakhir} from "./scenes/Penumpang";
import {FRAMES as PENUMPANG_FRAMES} from "./scenes/penumpangTiming";
import {FRAMES as DURIAN_FRAMES} from "./scenes/durianTiming";
import {JAKARTA_FRAMES, JakartaTenggelam} from "./scenes/JakartaTenggelam";
import {FPS, H, W} from "./styles/palette";

// Render with: npx remotion render src/index.ts <Id> out/<name>.mp4
export const Root: React.FC = () => (
  <>
    <Composition
      id="KenapaKitaButuhTidur"
      component={KenapaKitaButuhTidur}
      durationInFrames={TIDUR_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/tidur.mp3"}}
    />
    <Composition
      id="ModusNontonDrama"
      component={ModusNontonDrama}
      durationInFrames={DRAMA_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/drama.mp3"}}
    />
    <Composition
      id="MisteriFlannan"
      component={MisteriFlannan}
      durationInFrames={FLANNAN_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/flannan.mp3"}}
    />
    <Composition
      id="AyahPulang"
      component={AyahPulang}
      durationInFrames={AYAH_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/ayah.mp3"}}
    />
    <Composition
      id="PesanIbu"
      component={PesanIbu}
      durationInFrames={IBU_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/ibu.mp3"}}
    />
    <Composition
      id="BlackHole"
      component={BlackHole}
      durationInFrames={BLACKHOLE_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/blackhole.mp3"}}
    />
    <Composition
      id="GajiSama"
      component={GajiSama}
      durationInFrames={GAJI_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/gajisama.mp3"}}
    />
    <Composition
      id="PintarSaja"
      component={PintarSaja}
      durationInFrames={PINTAR_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/pintar.mp3"}}
    />
    <Composition
      id="BaduyBadak"
      component={BaduyBadak}
      durationInFrames={BADUY_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/baduy.mp3"}}
    />
    <Composition
      id="AsalQris"
      component={AsalQris}
      durationInFrames={QRIS_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/qris.mp3"}}
    />
    <Composition
      id="DuaCaraUang"
      component={DuaCaraUang}
      durationInFrames={UANG_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/uang.mp3"}}
    />
    <Composition
      id="DendamFilm"
      component={DendamFilm}
      durationInFrames={DENDAM_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/dendam.mp3"}}
    />
    <Composition
      id="AyahSepatu"
      component={AyahSepatu}
      durationInFrames={AYAHSEPATU_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/ayahsepatu.mp3"}}
    />
    <Composition
      id="TransferRahasia"
      component={TransferRahasia}
      durationInFrames={TRANSFER_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/transfer.mp3"}}
    />
    <Composition
      id="TukangParkir"
      component={TukangParkir}
      durationInFrames={PARKIR_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/parkir.mp3"}}
    />
    <Composition
      id="JedaTigaPuluh"
      component={JedaTigaPuluh}
      durationInFrames={JEDA_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/jeda.mp3"}}
    />
    <Composition
      id="SteveJobsApple"
      component={SteveJobsApple}
      durationInFrames={JOBS_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/jobs.mp3"}}
    />
    <Composition
      id="RoketGagal"
      component={RoketGagal}
      durationInFrames={ROKET_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/roket.mp3"}}
    />
    <Composition
      id="BitcoinNol"
      component={BitcoinNol}
      durationInFrames={BITCOIN_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/bitcoin.mp3"}}
    />
    <Composition
      id="JakartaTenggelam"
      component={JakartaTenggelam}
      durationInFrames={JAKARTA_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/jakarta.mp3"}}
    />
    <Composition
      id="HariTerakhir"
      component={HariTerakhir}
      durationInFrames={HARI_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/hariterakhir.mp3"}}
    />
    <Composition
      id="LeverageBitcoin"
      component={LeverageBitcoin}
      durationInFrames={LEVERAGE_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/leverage.mp3"}}
    />
    <Composition
      id="PancakePertama"
      component={PancakePertama}
      durationInFrames={PANCAKE_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/pancake.mp3"}}
    />
    <Composition
      id="TigaPilotDurian"
      component={TigaPilotDurian}
      durationInFrames={DURIAN_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/durian.mp3"}}
    />
    <Composition
      id="PenumpangTerakhir"
      component={PenumpangTerakhir}
      durationInFrames={PENUMPANG_FRAMES}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{narration: "audio/penumpang.mp3"}}
    />
    <Composition id="KartunDemo" component={KartunDemo} durationInFrames={DEMO_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
