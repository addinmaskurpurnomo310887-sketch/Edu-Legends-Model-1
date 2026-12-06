import React from 'react';
import { Calculator, Gamepad2, Shield, Swords, X } from 'lucide-react';
import { soundEngine } from '../services/audio';

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Panduan Bermain EDU LEGENDS</h2>
            <p className="text-xs text-slate-400">
              12 Hero Orisinal, 24 Item, Turtle & Lord, dan Pertarungan Matematika
            </p>
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 font-display font-bold text-amber-400 text-base">
              <Swords className="w-5 h-5" />
              <span>1. Aturan MOBA 5 vs 5 & Objektif</span>
            </div>
            <ul className="space-y-2 text-slate-300 text-xs leading-relaxed">
              <li>
                Kamu berada di <strong className="text-sky-400">Tim Biru</strong> bersama 4 Hero AI sekutu melawan 5 Hero AI <strong className="text-rose-400">Tim Merah</strong> di 3 lane: <strong>EXP, MID, GOLD</strong>.
              </li>
              <li>
                Gelombang Minion (Melee, Ranged, dan Siege) muncul setiap 30 detik mulai detik ke-30. Ikuti minion sebelum menyerang tower.
              </li>
              <li>
                <strong>Buff Biru & Merah</strong> memberi pengurangan cooldown/mana regen serta bonus serangan.
              </li>
              <li>
                <strong>Turtle</strong> memberi Gold, XP & Perisai satu tim. Mengalahkan <strong>Lord</strong> memanggil Lord Sekutu yang maju menghancurkan lane lawan!
              </li>
              <li>
                Hancurkan minimal satu Tower Dalam (Tier 3) untuk membuka perisai <strong>Base Kristal</strong>, lalu hancurkan Base lawan untuk menang.
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 font-display font-bold text-sky-400 text-base">
              <Calculator className="w-5 h-5" />
              <span>2. Sistem Pertarungan Matematika</span>
            </div>
            <ul className="space-y-2 text-slate-300 text-xs leading-relaxed">
              <li>
                Basic Attack selalu lancar tanpa gangguan soal. Tantangan Matematika Kelas 5 SD muncul saat mengaktifkan Skill pada interval soal, menaklukkan Buff/Turtle/Lord, atau menekan tombol <strong>Misi</strong>.
              </li>
              <li>
                <strong className="text-emerald-400">Jawaban Benar:</strong> Skill meluncur penuh + bonus Gold, XP, HP/Mana, dan buff Cerdas (+15% Serangan)!
              </li>
              <li>
                <strong className="text-amber-300">Combo 3x Benar Beruntun:</strong> Mengaktifkan daya serang super (+45% kekuatan skill)!
              </li>
              <li>
                Naik level hingga Lv.15 memberi <strong>Poin Skill (+)</strong> untuk meningkatkan level Skill 1, Skill 2, dan Ultimate (terbuka di Lv.4).
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 font-display font-bold text-emerald-400 text-base">
              <Gamepad2 className="w-5 h-5" />
              <span>3. Kontrol Laptop / Komputer</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-num text-slate-200">
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">WASD / Panah : Gerak</div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">Klik Kiri : Gerak / Target</div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">Spasi : Basic Attack</div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">Q / E / R : Skill 1, 2, Ult</div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">F / G / C : Spell / Regen / Aktif</div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">B / T / Esc : Shop / Recall / Jeda</div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 font-display font-bold text-rose-400 text-base">
              <Shield className="w-5 h-5" />
              <span>4. Kontrol HP Android & Layar Sentuh IFP</span>
            </div>
            <ul className="space-y-2 text-slate-300 text-xs leading-relaxed">
              <li>
                Gunakan <strong>Joystick Virtual</strong> di kiri bawah untuk menggerakkan hero.
              </li>
              <li>
                <strong>Seret tombol Skill 1, Skill 2, atau Ultimate</strong> untuk membidik arah serangan secara manual di arena 3D, atau ketuk cepat untuk tembakan otomatis.
              </li>
              <li>
                Tekan tanda <strong>+</strong> di atas tombol skill saat naik level untuk memperkuat kemampuan hero.
              </li>
              <li>
                Gunakan tombol <strong>Battle Spell</strong>, <strong>Regen</strong>, dan <strong>Recall</strong> di kanan bawah sesuai situasi pertempuran.
              </li>
            </ul>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            Mengerti, Siap Bermain
          </button>
        </div>
      </div>
    </div>
  );
};
