import { CreditCard, UserCheck } from 'lucide-react';
import type { SessionUser } from '../types/ais';
import type { PortalHeaderIdentity } from './PortalHeader';
import { VirtualIsicCardModule } from './MaisAdvancedFeatures';
import { apiFetch } from '../api/client';

type ProfileSubTab = 'osobne' | 'bankove' | 'isic';
type Notify = (type: 'success' | 'error', message: string) => void;

interface StudentProfileModuleProps {
  activeTab: string;
  user: SessionUser;
  headerIdentity: PortalHeaderIdentity;
  profileSubTab: ProfileSubTab;
  profilePhone: string;
  profilePersonalEmail: string;
  profileIban: string;
  profileAddress: string;
  consentAlumni: boolean;
  consentOffers: boolean;
  representativeName: string;
  setProfileSubTab: (tab: ProfileSubTab) => void;
  setProfilePhone: (value: string) => void;
  setProfilePersonalEmail: (value: string) => void;
  setProfileIban: (value: string) => void;
  setProfileAddress: (value: string) => void;
  setConsentAlumni: (value: boolean) => void;
  setConsentOffers: (value: boolean) => void;
  setRepresentativeName: (value: string) => void;
  notify: Notify;
}

// Rovnaké pravidlá ako backend (MaisPortalController.PHONE_REGEX / IBAN_REGEX)
const PHONE_REGEX = /^\+[1-9](?:[ -]?[0-9]){8,14}$/;
const IBAN_REGEX = /^(?:SK[0-9]{22}|(?!SK)[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30})$/;

/** Do telefónu povolí len číslice, + (iba na začiatku), medzery a pomlčky. */
export const sanitizePhoneInput = (value: string): string => {
  const cleaned = value.replace(/[^0-9+\s-]/g, '');
  const plusFirst = cleaned.trimStart().startsWith('+');
  return (plusFirst ? '+' : '') + cleaned.replace(/\+/g, '').replace(/\s{2,}/g, ' ').replace(/-{2,}/g, '-').trimStart();
};
/** IBAN: veľké písmená, bez medzier a iných znakov, max. 34 znakov. */
export const sanitizeIbanInput = (value: string): string => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 34);

export const phoneError = (phone: string): string | null => {
  const value = phone.trim();
  if (!value) return 'Telefónne číslo je povinné.';
  if (!value.startsWith('+')) return 'Číslo musí začínať predvoľbou krajiny, napr. +421.';
  if (!PHONE_REGEX.test(value)) return 'Neplatný formát. Príklad: +421 905 123 456 (9–15 číslic vrátane predvoľby).';
  return null;
};
export const ibanError = (iban: string): string | null => {
  if (!iban) return 'IBAN je povinný.';
  if (iban.startsWith('SK') && !/^SK[0-9]{22}$/.test(iban)) return `Slovenský IBAN má tvar SK + 22 číslic (zadaných ${Math.max(0, iban.length - 2)} znakov za SK).`;
  if (!IBAN_REGEX.test(iban)) return 'Neplatný IBAN: 2 písmená krajiny, 2 kontrolné číslice a 11–30 znakov A–Z / 0–9.';
  return null;
};

export function StudentProfileModule(props: StudentProfileModuleProps) {
  const {
    activeTab,
    user,
    headerIdentity,
    profileSubTab,
    profilePhone,
    profilePersonalEmail,
    profileIban,
    profileAddress,
    consentAlumni,
    consentOffers,
    representativeName,
    setProfileSubTab,
    setProfilePhone,
    setProfilePersonalEmail,
    setProfileIban,
    setProfileAddress,
    setConsentAlumni,
    setConsentOffers,
    setRepresentativeName,
    notify,
  } = props;

  return (
    <>        {activeTab === 'profil' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Ľavý bočný panel Profilu (podľa vzoru MAIS) */}
            <aside className="lg:col-span-3 bg-slate-50 border-r border-slate-200 p-5 flex flex-col justify-between gap-6">
              <div>
                <h2 className="text-2xl font-extrabold text-blue-700 mb-4">Profil</h2>
                <ul className="space-y-1.5 text-xs">
                  <li>
                    <button
                      onClick={() => setProfileSubTab('osobne')}
                      className={`w-full text-left px-3 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
                        profileSubTab === 'osobne'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      <span>•</span> Nastavenia (Osobné údaje)
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setProfileSubTab('bankove')}
                      className={`w-full text-left px-3 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
                        profileSubTab === 'bankove'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      <span>•</span> Bankové spojenia a kontakty
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setProfileSubTab('isic')}
                      className={`w-full text-left px-3 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
                        profileSubTab === 'isic'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100'
                      }`}
                    >
                      <span>•</span> Virtuálny preukaz ISIC / Strava
                    </button>
                  </li>
                </ul>
              </div>

              {/* Mobilná aplikácia MAIS ŠTUDENT promo karta */}
              <div className="rounded-2xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 text-white p-4 shadow-md space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-white/15">
                    MAIS MOBILE
                  </span>
                  <span className="text-[10px] text-blue-200 font-bold">Android / iOS</span>
                </div>
                <div>
                  <div className="text-base font-black tracking-wide">MAIS ŠTUDENT</div>
                  <p className="text-[11px] text-blue-100 leading-relaxed mt-1">
                    Mobilná aplikácia Modulárneho akademického informačného systému určená pre študentov TUKE.
                  </p>
                </div>
                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => notify('success', 'Odkaz na stiahnutie mobilnej aplikácie MAIS Študent bol skopírovaný.')}
                    className="w-full py-2 px-3 rounded-xl bg-white text-slate-900 font-extrabold text-xs hover:bg-blue-50 transition shadow-sm"
                  >
                    ▶ Google Play / App Store
                  </button>
                </div>
              </div>
            </aside>

            {/* Pravá hlavná časť: Osobné nastavenia alebo Bankové spojenia */}
            <div className="lg:col-span-9 p-6 md:p-8 space-y-6">
              {/* Hlavička sekcie */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      {profileSubTab === 'osobne'
                        ? 'Osobné nastavenia'
                        : profileSubTab === 'isic'
                        ? 'Virtuálny preukaz ISIC / ITIC & Stravovanie ŠDaJ'
                        : 'Bankové spojenia a úprava kontaktov'}
                    </h1>
                    <p className="text-xs text-slate-500">
                      Evidencia osobných, identifikačných a študijných údajov v systéme MAIS TUKE (syntetické demo údaje)
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setProfileSubTab(profileSubTab === 'isic' ? 'osobne' : 'isic')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    {profileSubTab === 'isic' ? '← Späť na Osobné údaje' : 'Virtuálna karta ISIC'}
                  </button>
                  <button
                    onClick={() => setProfileSubTab(profileSubTab === 'osobne' ? 'bankove' : 'osobne')}
                    className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 transition"
                  >
                    {profileSubTab === 'osobne' ? 'Upraviť kontakty a IBAN →' : '← Späť na prehľad Osobné nastavenia'}
                  </button>
                </div>
              </div>

              {profileSubTab === 'isic' ? (
                <VirtualIsicCardModule user={user} headerBadgeText={headerIdentity.badgeText} notify={notify} />
              ) : profileSubTab === 'osobne' ? (
                <div className="space-y-6">
                  {/* Hlavný blok: 2-stĺpcová tabuľka osobných údajov vľavo + Fotografia študenta vpravo */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    <div className="md:col-span-9 space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-y-2.5 gap-x-4 py-1">
                        <div className="sm:col-span-4 text-slate-600 font-medium">Meno a priezvisko</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">
                          Bc. {user.fullName}
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo čipovej karty</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          S4210009988776655 ISIC
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo študenta</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          S900148201 ({user.personalNumber})
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo štúdia</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          S900148201-2627FEI01
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Dátum narodenia</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">14.05.2003</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Miesto narodenia</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">Prešov</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Rodné číslo</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">030514/7712</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo OP</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">EA849201</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo pasu</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">PB9912045</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Štátna príslušnosť</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">Slovenská republika</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Rodinný stav</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">Slobodný</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Zdravotná spôsobilosť</div>
                        <div className="sm:col-span-8 font-bold text-emerald-700">zdravotne spôsobilý</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Trvalé bydlisko</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">
                          Hlavná 114/28, 080 01 Prešov
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Poštová adresa</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">{profileAddress}</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Tel. kontakt</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">{profilePhone}</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Email kontakt</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">
                          {user.personalNumber.toLowerCase()}@student.tuke.sk, {profilePersonalEmail}
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Bankové spojenie</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          7500004012/7500 (01. 09. 2024 -) IBAN: {profileIban}
                        </div>
                      </div>

                      {/* Súhlasy absolventa a firemných ponúk */}
                      <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-y-2.5 gap-x-4 items-center">
                        <div className="sm:col-span-4 text-slate-600 font-medium">
                          Súhlas so spracovaním osobných údajov absolventa
                        </div>
                        <div className="sm:col-span-8 flex items-center gap-3">
                          <span className="font-bold text-slate-900">{consentAlumni ? 'áno' : 'nie'}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setConsentAlumni(!consentAlumni);
                              notify('success', 'Súhlas so spracovaním údajov absolventa bol aktualizovaný.');
                            }}
                            className="text-[11px] text-blue-600 hover:underline font-semibold"
                          >
                            (Zmeniť)
                          </button>
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">
                          Súhlas so zasielaním firemných ponúk
                        </div>
                        <div className="sm:col-span-8 flex items-center gap-3">
                          <span className="font-bold text-slate-900">{consentOffers ? 'áno' : 'nie'}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setConsentOffers(!consentOffers);
                              notify('success', 'Súhlas so zasielaním firemných ponúk bol aktualizovaný.');
                            }}
                            className="text-[11px] text-blue-600 hover:underline font-semibold"
                          >
                            (Zmeniť)
                          </button>
                        </div>
                      </div>

                      {/* Variabilné symboly */}
                      <div className="pt-3 border-t border-slate-200 space-y-1.5">
                        <div className="font-bold text-slate-800">Variabilné symboly</div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-y-1.5 gap-x-4">
                          <div className="sm:col-span-4 text-slate-600 pl-2">- platby za ubytovanie</div>
                          <div className="sm:col-span-8 font-mono text-slate-800">2026990101</div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">- platby za štúdium</div>
                          <div className="sm:col-span-8 font-mono text-slate-800">
                            2627001101 , 2627001102 , 2627001103 , 2627001104
                          </div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">- ostatné</div>
                          <div className="sm:col-span-8 font-mono text-slate-800">
                            2627990011 , 2627990022 , 2627990033 , 2627990044 , 2627990055
                          </div>
                        </div>
                      </div>

                      {/* Povolenie k pobytu / Štatút študenta */}
                      <div className="pt-3 border-t border-slate-200 space-y-1.5">
                        <div className="font-bold text-slate-800">Evidencia štatútu študenta / dokladu</div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-y-1.5 gap-x-4">
                          <div className="sm:col-span-4 text-slate-600 pl-2">Číslo rozhodnutia</div>
                          <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                            TUKE-FEI-ST-2026/001-DEN
                          </div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">Platné od</div>
                          <div className="sm:col-span-8 font-bold text-slate-900">01.09.2026</div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">Platné do</div>
                          <div className="sm:col-span-8 font-bold text-slate-900">31.08.2028</div>
                        </div>
                      </div>

                      {/* Splnomocnenec */}
                      <div className="pt-3 border-t border-slate-200 space-y-1">
                        <div className="font-bold text-slate-800">Splnomocnenec študenta (preberanie korešpondencie)</div>
                        <div className="text-slate-600">
                          {representativeName
                            ? `Evidovaný splnomocnenec: ${representativeName}`
                            : 'V súčasnosti nemáte v systéme evidovanú informáciu o zákonnom zástupcovi, alebo splnomocnencovi'}
                        </div>
                      </div>
                    </div>

                    {/* Pravý stĺpec: Identifikačná fotografia študenta (ISIC portrét) */}
                    <div className="md:col-span-3 flex flex-col items-center">
                      <div className="w-36 h-44 rounded-xl border-2 border-slate-300 bg-gradient-to-b from-slate-200 to-slate-300 shadow-sm overflow-hidden flex flex-col items-center justify-end relative">
                        <svg viewBox="0 0 120 140" className="w-full h-full">
                          <rect width="120" height="140" fill="#e2e8f0" />
                          <circle cx="60" cy="48" r="24" fill="#94a3b8" />
                          <path d="M20 140 C20 98 100 98 100 140 Z" fill="#1e293b" />
                          <path d="M48 98 L60 125 L72 98 Z" fill="#ffffff" />
                          <path d="M58 103 L62 103 L63 125 L57 125 Z" fill="#1d4ed8" />
                        </svg>
                        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-extrabold">
                          ISIC OK
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-slate-700 mt-2 text-center">
                        Bc. {user.fullName}
                      </div>
                      <div className="text-[10px] text-slate-500 text-center">
                        Digitálna fotografia pre preukaz študenta TUKE
                      </div>
                    </div>
                  </div>

                  {/* Spodné upozornenie podľa vzoru MAIS */}
                  <div className="p-4 rounded-xl bg-amber-50 border-l-4 border-amber-500 text-amber-950 text-xs flex items-start gap-3">
                    <span className="text-lg font-black leading-none text-amber-600">!</span>
                    <div>
                      <strong>Upozornenie!</strong> V prípade nesprávnosti zaevidovaných osobných údajov je potrebné
                      bezodkladne kontaktovať študijné oddelenie fakulty (FEI TUKE) za účelom uskutočnenia nápravy.
                    </div>
                  </div>
                </div>
              ) : (
                /* Pod-karta: Bankové spojenia a úprava kontaktov */
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const phone = profilePhone.trim();
                    const iban = sanitizeIbanInput(profileIban);
                    const validationError = phoneError(phone) || ibanError(iban);
                    if (validationError) {
                      notify('error', validationError);
                      return;
                    }
                    try {
                      await apiFetch('/api/portal/profile', { method: 'PUT', body: JSON.stringify({ phone, email: profilePersonalEmail, iban }) });
                      notify('success', 'Kontaktné údaje, e-mail a bankové spojenie (IBAN) boli uložené v profile MAIS.');
                      setProfileSubTab('osobne');
                    } catch (error) {
                      notify('error', error instanceof Error ? error.message : 'Kontaktné údaje sa nepodarilo uložiť.');
                    }
                  }}
                  className="space-y-4 text-xs max-w-2xl"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Telefónny kontakt</label>
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={20}
                        aria-label="Telefónny kontakt"
                        aria-invalid={!!phoneError(profilePhone)}
                        aria-describedby="profile-phone-error"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(sanitizePhoneInput(e.target.value))}
                        className={`w-full px-3.5 py-2 rounded-xl border text-sm ${phoneError(profilePhone) ? 'border-red-500 bg-red-50 focus:outline-red-500' : 'border-slate-300'}`}
                      />
                      {phoneError(profilePhone) && (
                        <p id="profile-phone-error" role="alert" className="mt-1 text-[11px] font-semibold text-red-600">{phoneError(profilePhone)}</p>
                      )}
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Súkromný e-mail</label>
                      <input
                        type="email"
                        value={profilePersonalEmail}
                        onChange={(e) => setProfilePersonalEmail(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Bankový účet (IBAN) pre vyplácanie štipendií a vratiek kaucie ŠDaJ
                    </label>
                    <input
                      type="text"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={34}
                      aria-label="IBAN"
                      aria-invalid={!!ibanError(profileIban)}
                      aria-describedby="profile-iban-error"
                      value={profileIban}
                      onChange={(e) => setProfileIban(sanitizeIbanInput(e.target.value))}
                      className={`w-full px-3.5 py-2 rounded-xl border font-mono text-sm ${ibanError(profileIban) ? 'border-red-500 bg-red-50 focus:outline-red-500' : 'border-slate-300'}`}
                    />
                    {ibanError(profileIban) ? (
                      <p id="profile-iban-error" role="alert" className="mt-1 text-[11px] font-semibold text-red-600">{ibanError(profileIban)}</p>
                    ) : (
                      <p id="profile-iban-error" className="mt-1 text-[11px] text-slate-500">Formát: SK + 22 číslic, bez medzier (napr. SK8975000000004012345678).</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Poštová / korešpondenčná adresa</label>
                    <input
                      type="text"
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Splnomocnenec na preberanie písomností (voliteľné)
                    </label>
                    <input
                      type="text"
                      value={representativeName}
                      onChange={(e) => setRepresentativeName(e.target.value)}
                      placeholder="napr. Ing. Peter Novák (otec)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={!!(phoneError(profilePhone) || ibanError(profileIban))}
                      title={phoneError(profilePhone) || ibanError(profileIban) || undefined}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
                    >
                      Uložiť zmeny v profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileSubTab('osobne')}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                    >
                      Zrušiť
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: ÚVOD (Nástenka a oznamy TUKE)                 */}
        {/* -------------------------------------------------- */}
    </>
  );
}
