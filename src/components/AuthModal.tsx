import { KeyRound, Shield, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, setAuthSessionTokens } from '../lib/api';
import type { LocationSearchResult, ServiceCategory, ServiceLocationType, UserAccount, UserRole } from '../lib/types';
import { PhonebookContactButton } from './PhonebookContactButton';
import { ProfileImagePicker } from './ProfileImagePicker';
import { RegistrationLocationSelector, type RegistrationAddressParts } from './RegistrationLocationSelector';

export type AuthModalMode = 'login' | 'register' | 'creator' | 'recovery';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  onClose: () => void;
  onSuccess: (user: UserAccount) => void;
}

function validateBangladeshPhoneNumbers(primary: string, additional: string[]) {
  const numbers = [primary, ...additional].map((value) => value.trim()).filter(Boolean);
  if (numbers.length > 5) throw new Error('প্রধান নম্বরসহ সর্বোচ্চ ৫টি মোবাইল নম্বর দেওয়া যাবে।');
  const normalized = numbers.map((value) => value.replace(/[\s()-]/g, '').replace(/^\+?88/, ''));
  if (normalized.some((value) => !/^01[3-9]\d{8}$/.test(value))) throw new Error('প্রতিটি মোবাইল নম্বর ১১ সংখ্যার বাংলাদেশি নম্বর হতে হবে।');
  if (new Set(normalized).size !== normalized.length) throw new Error('একই মোবাইল নম্বর একাধিকবার দেওয়া যাবে না।');
}

export function AuthModal({ open, initialMode = 'login', onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [phone, setPhone] = useState('');
  const [mobileNumbers, setMobileNumbers] = useState<string[]>(['', '', '', '']);
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopType, setShopType] = useState('');
  const [addressParts, setAddressParts] = useState<RegistrationAddressParts>({ divisionId: '', districtId: '', upazilaId: '', policeStationId: '', policeStationName: '', cityCorporationId: '', unionOrAreaId: '', municipalityId: '', wardId: '', wardName: '', localAreaName: '', villageName: '', stationName: '' });
  const [registrationGps, setRegistrationGps] = useState<{ lat: number; lng: number } | null>(null);
  const [registrationGpsPrecision, setRegistrationGpsPrecision] = useState<'exact' | 'area' | undefined>('area');
  const [detailedAddress, setDetailedAddress] = useState('');
  const [startingWage, setStartingWage] = useState('');
  const [providerCategories, setProviderCategories] = useState<ServiceCategory[]>([]);
  const [providerCategoryIds, setProviderCategoryIds] = useState<string[]>([]);
  const [skillsText, setSkillsText] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [providerBio, setProviderBio] = useState('');
  const [serviceMode, setServiceMode] = useState<ServiceLocationType | ''>('');
  const [travelRadius, setTravelRadius] = useState('10');
  const [travelFee, setTravelFee] = useState('0');
  const [openingHours, setOpeningHours] = useState('সকাল ৯:০০ – রাত ৮:০০');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [role, setRole] = useState<UserRole>('customer');
  const [addressLocation, setAddressLocation] = useState<LocationSearchResult | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [recoveryReason, setRecoveryReason] = useState('');
  const [recoveryMethod, setRecoveryMethod] = useState<'code' | 'admin' | 'grant'>('code');
  const [recoveryGrantToken, setRecoveryGrantToken] = useState('');
  const [recoveryTrackingToken, setRecoveryTrackingToken] = useState('');
  const [recoveryTrackingStatus, setRecoveryTrackingStatus] = useState<{ status: string; reviewNotes: string | null; createdAt: string; reviewedAt: string | null; grantExpiresAt: string | null; message: string } | null>(null);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [creatorStatus, setCreatorStatus] = useState<{
    canClaimInitialCreator: boolean;
    requiresSetupCode: boolean;
    creatorSetupClaimed: boolean;
    demoMode?: boolean;
  } | null>(null);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError('');
      setInfoMsg('');
      setRecoveryTrackingToken('');
      setRecoveryTrackingStatus(null);
      setRecoveryGrantToken('');
    }
  }, [open, initialMode]);

  // Creator setup status is only needed in Creator mode. Do not make an
  // unnecessary database request whenever an ordinary customer opens Login.
  useEffect(() => {
    if (!open || mode !== 'register' || role === 'customer') return;
    let active = true;
    api.getCategories().then((response) => {
      if (active) setProviderCategories(response.items.filter((item) => item.status === 'active'));
    }).catch(() => { if (active) setProviderCategories([]); });
    return () => { active = false; };
  }, [open, mode, role]);

  useEffect(() => {
    if (!open || mode !== 'creator') return;
    let active = true;
    api.getCreatorSetupStatus()
      .then((res) => { if (active) setCreatorStatus(res); })
      .catch(() => {});
    return () => { active = false; };
  }, [open, mode]);

  if (!open) return null;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login({ phone, password });
      setAuthSessionTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        sessionId: res.sessionId,
      });
      onSuccess(res.user);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'লগইন ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  }

  async function quickDemoLogin(demoPhone: string, demoPw: string) {
    setError('');
    setLoading(true);
    try {
      const res = await api.login({ phone: demoPhone, password: demoPw });
      setAuthSessionTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        sessionId: res.sessionId,
      });
      onSuccess(res.user);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ডেমো লগইন ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      validateBangladeshPhoneNumbers(phone, mobileNumbers);
      if (!addressLocation) throw new Error('আপনার পূর্ণ লোকেশন নির্বাচন করুন।');
      if (role === 'shop_owner' && shopName.trim().length < 2) throw new Error('দোকান / প্রতিষ্ঠানের নাম কমপক্ষে ২ অক্ষরে লিখুন।');
      if (role !== 'customer' && providerCategoryIds.length === 0) throw new Error('কমপক্ষে একটি সেবা ক্যাটাগরি নির্বাচন করুন।');
      if (role !== 'customer' && !serviceMode) throw new Error('Home Service, Shop Service অথবা Both নির্বাচন করুন।');
      const res = await api.register({
        fullName,
        phone,
        mobileNumbers: mobileNumbers.map((value) => value.trim()).filter(Boolean),
        profileImageUrl: profileImageUrl || undefined,
        shopName: role === 'shop_owner' ? shopName.trim() : undefined,
        shopType: role === 'shop_owner' ? shopType.trim() : undefined,
        password,
        confirmPassword,
        role,
        locationId: addressLocation.location.id,
        divisionId: addressParts.divisionId || null,
        districtId: addressParts.districtId || null,
        upazilaId: addressParts.upazilaId || null,
        policeStationId: addressParts.policeStationId || null,
        policeStationName: addressParts.policeStationName,
        municipalityId: addressParts.municipalityId || null,
        cityCorporationId: addressParts.cityCorporationId || null,
        unionOrAreaId: addressParts.unionOrAreaId || null,
        wardId: addressParts.wardId || null,
        wardName: addressParts.wardName.trim(),
        localAreaName: addressParts.localAreaName.trim(),
        villageName: addressParts.villageName.trim(),
        stationName: addressParts.stationName.trim(),
        detailedAddress: detailedAddress.trim(),
        mapLat: registrationGps?.lat ?? null,
        mapLng: registrationGps?.lng ?? null,
        mapLocationPrecision: registrationGps ? registrationGpsPrecision : undefined,
        startingWage: startingWage.trim() === '' ? null : Number(startingWage),
        categoryIds: providerCategoryIds,
        skills: skillsText.split(/[,;\n]+/).map((value) => value.trim()).filter(Boolean),
        experienceYears: experienceYears.trim() === '' ? 0 : Number(experienceYears),
        bioBn: providerBio.trim(),
        serviceMode: role === 'customer' ? undefined : (serviceMode as ServiceLocationType),
        maxTravelRadiusKm: role === 'customer' ? undefined : Number(travelRadius || 0),
        travelFeeBase: role === 'customer' ? undefined : Number(travelFee || 0),
        openingHours: role === 'customer' ? undefined : openingHours.trim(),
        acceptedTerms,
      });
      setAuthSessionTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        sessionId: res.sessionId,
      });
      onSuccess(res.user);
      if (res.providerClaimRequest) {
        setInfoMsg(`আপনার অ্যাকাউন্ট তৈরি হয়েছে। ${res.providerClaimRequest.matchedProfileCount}টি বিদ্যমান কমিউনিটি প্রোফাইলের সঙ্গে নম্বর মেলায় মালিকানা যাচাইয়ের অনুরোধ জমা হয়েছে। Admin স্বাধীনভাবে যাচাই না করা পর্যন্ত প্রোফাইলের মালিকানা পরিবর্তন হবে না।`);
        return;
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'নিবন্ধন ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateCreator(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      validateBangladeshPhoneNumbers(phone, mobileNumbers);
      if (!acceptedTerms) throw new Error('শর্তাবলী ও প্রাইভেসি নীতিমালায় সম্মতি দিন।');
      const res = await api.setupCreator({
        fullName,
        phone,
        mobileNumbers: mobileNumbers.map((value) => value.trim()).filter(Boolean),
        email: email.trim() || undefined,
        profileImageUrl: profileImageUrl || undefined,
        acceptedTerms,
        password,
        confirmPassword,
        setupCode: setupCode.trim() || undefined,
      });
      setAuthSessionTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        sessionId: res.sessionId,
      });
      onSuccess(res.user);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'অ্যাডমিন / ক্রিয়েটর অ্যাকাউন্ট তৈরি ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  }

  async function handleRecovery(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await api.requestPasswordReset({ phone, reason: recoveryReason });
      setInfoMsg(`${res.message} ${res.trackingInstructions}`);
      setRecoveryTrackingToken(res.trackingToken);
      setRecoveryTrackingStatus(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'রিকভারি অনুরোধ ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckRecoveryStatus() {
    setError('');
    setLoading(true);
    try {
      const result = await api.getPasswordRecoveryStatus(recoveryTrackingToken);
      setRecoveryTrackingStatus(result);
      setInfoMsg(result.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Recovery Status দেখা যায়নি।');
    } finally {
      setLoading(false);
    }
  }

  async function handleRecoveryByCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await api.resetPasswordWithRecoveryCode({
        phone, code: recoveryCode, newPassword: recoveryNewPassword,
      });
      setInfoMsg(res.message);
      setRecoveryCode('');
      setRecoveryNewPassword('');
      setMode('login');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Recovery Code দিয়ে পাসওয়ার্ড পরিবর্তন করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }

  async function handleRecoveryByGrant(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await api.resetPasswordWithGrant({
        phone,
        grantToken: recoveryGrantToken,
        newPassword: recoveryNewPassword,
      });
      setInfoMsg(res.message);
      setRecoveryGrantToken('');
      setRecoveryNewPassword('');
      setMode('login');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Admin Reset Grant দিয়ে পাসওয়ার্ড পরিবর্তন করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }

  const creatorFormOpen = Boolean(
    creatorStatus?.canClaimInitialCreator || creatorStatus?.requiresSetupCode
  );
  const showDemoHelpers = Boolean(creatorStatus?.demoMode && !import.meta.env.PROD);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাকাউন্ট লগইন ও নিবন্ধন"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#081F17] border border-[#235643] rounded-2xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto text-[#F1F7F4] shadow-2xl">
        {/* Brand Top Header matching Screenshot 1 */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/Charu_Logo_bb9943f1.jpeg"
              alt="সেবা বন্ধু (চারু) লোগো"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl object-cover border border-amber-400/50 shrink-0"
            />
            <div>
              <h2 className="text-lg font-bold text-[#6EE7B7]">
                {mode === 'login'
                  ? 'মোবাইল ও পাসওয়ার্ড দিয়ে লগইন'
                  : mode === 'register'
                    ? 'নতুন অ্যাকাউন্ট নিবন্ধন'
                    : mode === 'creator'
                      ? 'অ্যাডমিন / ক্রিয়েটর অ্যাকাউন্ট তৈরি'
                      : 'পাসওয়ার্ড রিকভারি সহায়তা'}
              </h2>
              <p className="text-xs text-[#9CC0B1] mt-0.5">
                কোনো OTP ছাড়াই নিরাপদ মোবাইল নম্বর + পাসওয়ার্ড অথেন্টিকেশন
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="বন্ধ করুন"
            onClick={onClose}
            className="p-1.5 text-[#8BB3A3] hover:text-white rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Mode Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-[#061812] border border-[#1B4636] rounded-xl text-[11px] sm:text-xs font-semibold">
          {(
            [
              ['login', 'লগইন'],
              ['register', 'নিবন্ধন'],
              ['creator', 'অ্যাডমিন'],
              ['recovery', 'রিকভারি'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setError('');
                setInfoMsg('');
              }}
              className={`py-2 rounded-lg transition-colors whitespace-nowrap ${
                mode === id
                  ? 'bg-[#9A3D12] text-white'
                  : 'text-[#9CC0B1] hover:text-[#F1F7F4]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 text-xs font-medium text-rose-200 bg-rose-950/70 border border-rose-500/40 rounded-lg">
            {error}
          </div>
        )}
        {infoMsg && (
          <div className="p-3 text-xs font-medium text-emerald-200 bg-emerald-950/80 border border-emerald-500/40 rounded-lg">
            {infoMsg}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-phone" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                মোবাইল নম্বর (01XXXXXXXXX বা +8801XXXXXXXXX)
              </label>
              <input
                id="login-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D] font-mono-tabular focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                পাসওয়ার্ড
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="আপনার পাসওয়ার্ড লিখুন"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D] focus:outline-none focus:border-emerald-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-bold text-[#05241B] bg-[#7DE0C1] hover:bg-[#95ECD0] rounded-xl transition-colors disabled:opacity-60"
            >
              {loading ? 'যাচাই হচ্ছে...' : 'লগইন করুন'}
            </button>

            {showDemoHelpers && (
              <div className="pt-3 border-t border-[#1A4234] space-y-2">
                <div className="text-xs font-semibold text-[#8BB3A3]">
                  প্রিভিউ ও টেস্টিংয়ের জন্য দ্রুত ডেমো অ্যাকাউন্ট:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => quickDemoLogin('01711000001', 'Charu@2026')}
                    className="px-3 py-2 text-xs font-medium bg-[#0D261D] hover:bg-[#133A2C] text-[#E6F2EC] border border-[#1E4A3A] rounded-xl text-left"
                  >
                    Customer (রাশেদুল)
                  </button>
                  <button
                    type="button"
                    onClick={() => quickDemoLogin('01711000002', 'Charu@2026')}
                    className="px-3 py-2 text-xs font-medium bg-[#0D261D] hover:bg-[#133A2C] text-[#E6F2EC] border border-[#1E4A3A] rounded-xl text-left"
                  >
                    Worker (কামাল ইলেকট্রিক)
                  </button>
                  <button
                    type="button"
                    onClick={() => quickDemoLogin('01711000003', 'Charu@2026')}
                    className="px-3 py-2 text-xs font-medium bg-[#0D261D] hover:bg-[#133A2C] text-[#E6F2EC] border border-[#1E4A3A] rounded-xl text-left"
                  >
                    Shop Owner (চারু প্রিন্ট)
                  </button>
                  <button
                    type="button"
                    onClick={() => quickDemoLogin('01711000099', 'Admin@Charu2026')}
                    className="px-3 py-2 text-xs font-semibold bg-[#9A3D12]/25 hover:bg-[#9A3D12]/40 text-amber-200 rounded-xl text-left border border-[#C25A27]/50"
                  >
                    Super Admin (নুসরাত)
                  </button>
                </div>
              </div>
            )}
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            {(role === 'provider' || role === 'shop_owner') && (
              <PhonebookContactButton
                onSelectContact={({ name, phone: pickedPhone }) => {
                  if (name) setFullName(name);
                  if (pickedPhone) setPhone(pickedPhone);
                }}
              />
            )}
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                পূর্ণ নাম
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="আপনার নাম"
                className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                  মোবাইল নম্বর
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D] font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <p className="text-xs font-semibold text-[#C7DFD4]">অতিরিক্ত মোবাইল নম্বর (ঐচ্ছিক, মূল নম্বরসহ সর্বোচ্চ ৫টি)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {mobileNumbers.map((value, index) => (
                    <input key={index} type="tel" inputMode="tel" value={value} maxLength={17}
                      onChange={(e) => setMobileNumbers((old) => old.map((item, i) => i === index ? e.target.value : item))}
                      placeholder={`বিকল্প নম্বর ${index + 1} (ঐচ্ছিক)`}
                      className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D]" />
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="reg-role" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                  ব্যবহারকারীর ধরন
                </label>
                <select
                  id="reg-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]"
                >
                  <option value="customer">গ্রাহক (Customer)</option>
                  <option value="provider">কর্মী / মিস্ত্রি (Provider)</option>
                  <option value="shop_owner">দোকান মালিক (Shop Owner)</option>
                </select>
              </div>
            </div>
            <ProfileImagePicker value={profileImageUrl} onChange={setProfileImageUrl} label="প্রোফাইল ছবি (ঐচ্ছিক)" />
            {role === 'shop_owner' && (
              <div className="space-y-2">
                <label htmlFor="reg-shop-name" className="block text-xs font-semibold text-[#C7DFD4]">দোকান / প্রতিষ্ঠানের নাম *</label>
                <input id="reg-shop-name" required minLength={2} value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="দোকান বা প্রতিষ্ঠানের নাম" className="w-full px-3 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                <label htmlFor="reg-shop-type" className="block text-xs font-semibold text-[#C7DFD4]">দোকানের ধরন (ঐচ্ছিক)</label>
                <input id="reg-shop-type" value={shopType} onChange={(e) => setShopType(e.target.value)} placeholder="যেমন: কম্পিউটার ও ডিজিটাল সার্ভিস" className="w-full px-3 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
              </div>
            )}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#C7DFD4] mb-1">পূর্ণ ঠিকানা ও লোকেশন নির্বাচন</span>
              <RegistrationLocationSelector
                selected={addressLocation}
                onChange={(nextLocation) => {
                  if (nextLocation?.location.id !== addressLocation?.location.id) {
                    setRegistrationGps(null);
                    setRegistrationGpsPrecision('area');
                  }
                  setAddressLocation(nextLocation);
                }}
                initialParts={addressParts}
                onAddressChange={setAddressParts}
                initialCoordinates={registrationGps}
                onCoordinatesChange={(point, precision) => { setRegistrationGps(point); setRegistrationGpsPrecision(point ? precision : undefined); }}
              />
              <label htmlFor="reg-detailed-address" className="block text-xs font-semibold text-[#C7DFD4]">বিস্তারিত ঠিকানা / বাড়ি, রাস্তা, পরিচিত স্থান</label>
              <textarea id="reg-detailed-address" rows={2} value={detailedAddress} onChange={(e) => setDetailedAddress(e.target.value)} placeholder="বাড়ি / সড়ক / বাজার / পরিচিত স্থান" className="w-full px-3 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
            </div>
            {role !== 'customer' && (
              <div className="space-y-3 rounded-xl border border-[#235643] bg-[#0A2119] p-3">
                <p className="text-xs font-bold text-emerald-200">সেবা প্রদানকারীর তথ্য</p>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#C7DFD4]">সেবা ক্যাটাগরি (এক বা একাধিক নির্বাচন করুন) *</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {providerCategories.map((category) => (
                      <label key={category.id} className="flex items-center gap-2 text-xs text-[#D6E9E0]">
                        <input type="checkbox" checked={providerCategoryIds.includes(category.id)} onChange={(e) => setProviderCategoryIds((current) => e.target.checked ? [...current, category.id] : current.filter((id) => id !== category.id))} />
                        <span>{category.nameBn} / {category.nameEn}</span>
                      </label>
                    ))}
                  </div>
                  {providerCategories.length === 0 && <p className="text-xs text-amber-200">ক্যাটাগরি লোড হচ্ছে বা পাওয়া যায়নি। পরে আবার চেষ্টা করুন।</p>}
                </div>
                <div>
                  <label htmlFor="reg-service-mode" className="block text-xs font-semibold text-[#C7DFD4] mb-1">সেবা দেওয়ার স্থান *</label>
                  <select id="reg-service-mode" required value={serviceMode} onChange={(e) => setServiceMode(e.target.value as ServiceLocationType | '')} className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]">
                    <option value="">নির্বাচন করুন</option><option value="home">Home Service — গ্রাহকের ঠিকানায়</option><option value="shop">Shop / Workplace Service</option><option value="both">Both — উভয় স্থানে</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-skills" className="block text-xs font-semibold text-[#C7DFD4] mb-1">দক্ষতা / সেবা (কমা দিয়ে আলাদা করুন)</label>
                  <input id="reg-skills" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="যেমন: ওয়্যারিং, মেরামত, ইনস্টলেশন" className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div><label htmlFor="reg-experience" className="block text-xs font-semibold text-[#C7DFD4] mb-1">অভিজ্ঞতা (বছর)</label><input id="reg-experience" type="number" min="0" max="60" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]" /></div>
                  <div><label htmlFor="reg-starting-wage" className="block text-xs font-semibold text-[#C7DFD4] mb-1">শুরুর মূল্য / মজুরি (৳)</label><input id="reg-starting-wage" type="number" min="0" value={startingWage} onChange={(e) => setStartingWage(e.target.value)} placeholder="ঐচ্ছিক" className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]" /></div>
                </div>
                <div><label htmlFor="reg-bio" className="block text-xs font-semibold text-[#C7DFD4] mb-1">পরিচিতি</label><textarea id="reg-bio" rows={2} value={providerBio} onChange={(e) => setProviderBio(e.target.value)} placeholder="আপনার কাজ ও অভিজ্ঞতা সম্পর্কে লিখুন" className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]" /></div>
                {serviceMode !== 'shop' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div><label htmlFor="reg-radius" className="block text-xs font-semibold text-[#C7DFD4] mb-1">সেবা দেওয়ার সর্বোচ্চ দূরত্ব (কিমি)</label><input id="reg-radius" type="number" min="0" max="200" value={travelRadius} onChange={(e) => setTravelRadius(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]" /></div>
                  <div><label htmlFor="reg-travel-fee" className="block text-xs font-semibold text-[#C7DFD4] mb-1">যাতায়াত খরচ (৳)</label><input id="reg-travel-fee" type="number" min="0" value={travelFee} onChange={(e) => setTravelFee(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]" /></div>
                </div>}
                {serviceMode !== 'home' && <div><label htmlFor="reg-opening-hours" className="block text-xs font-semibold text-[#C7DFD4] mb-1">দোকান / প্রতিষ্ঠানের সময়সূচি</label><input id="reg-opening-hours" value={openingHours} onChange={(e) => setOpeningHours(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#081D16] border border-[#235643] rounded-xl text-[#F1F7F4]" /></div>}
              </div>
            )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-pw" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                  পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
                </label>
                <input
                  id="reg-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]"
                />
              </div>
              <div>
                <label htmlFor="reg-pw2" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                  পাসওয়ার্ড নিশ্চিত করুন
                </label>
                <input
                  id="reg-pw2"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#9CC0B1] pt-1">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="rounded border-[#235643] accent-emerald-400"
              />
              <span>আমি সেবা বন্ধু (চারু)-এর শর্তাবলী ও প্রাইভেসি নীতিমালা মেনে নিচ্ছি।</span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-bold text-[#05241B] bg-[#7DE0C1] hover:bg-[#95ECD0] rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'অ্যাকাউন্ট তৈরি করুন'}</span>
            </button>
          </form>
        )}

        {mode === 'creator' && (
          <div className="space-y-4">
            <div className="p-3 bg-[#9A3D12]/20 border border-[#C25A27]/50 rounded-xl text-xs text-amber-200 flex items-start gap-2">
              <Shield className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                {creatorStatus?.requiresSetupCode
                  ? 'নতুন অ্যাডমিন / ক্রিয়েটর (Super Admin) অ্যাকাউন্ট তৈরি করতে আপনার তথ্য ও ADMIN_SETUP_CODE লিখুন।'
                  : creatorStatus?.canClaimInitialCreator
                    ? 'প্রথমবার ক্রিয়েটর / Super Admin অ্যাকাউন্ট তৈরি করুন — এই ফর্ম একবার ব্যবহারের পর স্বয়ংক্রিয়ভাবে লক হয়ে যাবে।'
                    : 'প্রাথমিক ক্রিয়েটর অ্যাকাউন্ট ইতোমধ্যে তৈরি হয়েছে। নিচ থেকে Super Admin লগইন করুন অথবা অ্যাডমিন প্যানেল থেকে নতুন অ্যাডমিন যুক্ত করুন।'}
              </span>
            </div>

            {creatorFormOpen ? (
              <form onSubmit={handleCreateCreator} className="space-y-3">
                <ProfileImagePicker value={profileImageUrl} onChange={setProfileImageUrl} label="ক্রিয়েটর / অ্যাডমিনের প্রোফাইল ছবি (ঐচ্ছিক)" />
                <div>
                  <label htmlFor="cr-name" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                    ক্রিয়েটর / অ্যাডমিনের নাম *
                  </label>
                  <input
                    id="cr-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="আপনার পূর্ণ নাম"
                    className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cr-phone" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                      মোবাইল নম্বর *
                    </label>
                    <input
                      id="cr-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D] font-mono-tabular"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-2">
                    <p className="text-xs font-semibold text-[#C7DFD4]">অতিরিক্ত মোবাইল নম্বর (ঐচ্ছিক, মূল নম্বরসহ সর্বোচ্চ ৫টি)</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {mobileNumbers.map((value, index) => (
                        <input key={index} type="tel" inputMode="tel" value={value} maxLength={17}
                          onChange={(e) => setMobileNumbers((old) => old.map((item, i) => i === index ? e.target.value : item))}
                          placeholder={`বিকল্প নম্বর ${index + 1} (ঐচ্ছিক)`}
                          className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D]" />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cr-email" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                      ইমেইল (ঐচ্ছিক)
                    </label>
                    <input
                      id="cr-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D]"
                    />
                  </div>
                </div>
                {creatorStatus?.requiresSetupCode && (
                  <div>
                    <label htmlFor="cr-code" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                      ADMIN_SETUP_CODE *
                    </label>
                    <input
                      id="cr-code"
                      type="password"
                      required
                      value={setupCode}
                      onChange={(e) => setSetupCode(e.target.value)}
                      placeholder="Secrets থেকে সেট করা কোড দিন"
                      className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] placeholder:text-[#789D8D]"
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cr-pw" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                      পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
                    </label>
                    <input
                      id="cr-pw"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cr-pw2" className="block text-xs font-semibold text-[#C7DFD4] mb-1">
                      পাসওয়ার্ড নিশ্চিত করুন *
                    </label>
                    <input
                      id="cr-pw2"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]"
                    />
                  </div>
                </div>
                <label className="flex items-start gap-2 text-xs text-[#BBD6CB]"><input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 accent-emerald-400"/><span>আমি সেবা বন্ধু (চারু)-এর শর্তাবলী ও প্রাইভেসি নীতিমালা মেনে নিচ্ছি। *</span></label>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#9A3D12] hover:bg-[#B44B18] rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  <span>{loading ? 'তৈরি হচ্ছে...' : 'আমার অ্যাডমিন / ক্রিয়েটর অ্যাকাউন্ট তৈরি করুন'}</span>
                </button>
              </form>
            ) : showDemoHelpers ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => quickDemoLogin('01711000099', 'Admin@Charu2026')}
                  className="w-full py-2.5 px-4 text-sm font-bold text-[#05241B] bg-[#7DE0C1] hover:bg-[#95ECD0] rounded-xl transition-colors"
                >
                  ডিফল্ট Super Admin অ্যাকাউন্টে প্রবেশ করুন
                </button>
              </div>
            ) : (
              <div className="p-3 bg-[#0D261D] border border-[#1E4A3A] rounded-xl text-xs text-[#BBD6CB] leading-relaxed">
                প্রাথমিক ক্রিয়েটর অ্যাকাউন্ট ইতোমধ্যে তৈরি করা হয়েছে। অনুগ্রহ করে{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[#6EE7B7] font-bold underline underline-offset-2"
                >
                  লগইন ট্যাব
                </button>{' '}
                থেকে আপনার মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।
              </div>
            )}
          </div>
        )}

        {mode === 'recovery' && (
          <div className="space-y-4">
            <div className="p-3 bg-[#0D261D] border border-[#1E4A3A] rounded-xl text-xs text-[#BBD6CB]">
              নিরাপত্তার জন্য কোনো SMS/Email OTP ব্যবহার করা হয় না। আপনার Recovery Code অথবা Creator/Admin সহায়তা ব্যবহার করুন।
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={() => { setRecoveryMethod('code'); setError(''); setInfoMsg(''); }} className={`py-2 rounded-lg text-[11px] font-bold border ${recoveryMethod === 'code' ? 'bg-emerald-800 border-emerald-400 text-white' : 'border-[#235643] text-[#9CC0B1]'}`}>Recovery Code</button>
              <button type="button" onClick={() => { setRecoveryMethod('grant'); setError(''); setInfoMsg(''); }} className={`py-2 rounded-lg text-[11px] font-bold border ${recoveryMethod === 'grant' ? 'bg-emerald-800 border-emerald-400 text-white' : 'border-[#235643] text-[#9CC0B1]'}`}>Admin Grant</button>
              <button type="button" onClick={() => { setRecoveryMethod('admin'); setError(''); setInfoMsg(''); }} className={`py-2 rounded-lg text-[11px] font-bold border ${recoveryMethod === 'admin' ? 'bg-emerald-800 border-emerald-400 text-white' : 'border-[#235643] text-[#9CC0B1]'}`}>সহায়তা</button>
            </div>
            {recoveryMethod === 'code' ? (
              <form onSubmit={handleRecoveryByCode} className="space-y-3">
                <label className="block text-xs font-semibold text-[#C7DFD4]">নিবন্ধিত মোবাইল নম্বর</label>
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                <label className="block text-xs font-semibold text-[#C7DFD4]">Recovery Code</label>
                <input required autoComplete="off" value={recoveryCode} onChange={(e) => setRecoveryCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX-..." className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] font-mono" />
                <label className="block text-xs font-semibold text-[#C7DFD4]">নতুন পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)</label>
                <input type="password" required minLength={10} autoComplete="new-password" value={recoveryNewPassword} onChange={(e) => setRecoveryNewPassword(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                <button type="submit" disabled={loading} className="w-full py-2.5 text-sm font-bold text-[#05241B] bg-[#7DE0C1] rounded-xl">{loading ? 'যাচাই হচ্ছে…' : 'Recovery Code দিয়ে পাসওয়ার্ড পরিবর্তন'}</button>
              </form>
            ) : recoveryMethod === 'grant' ? (
              <form onSubmit={handleRecoveryByGrant} className="space-y-3">
                <label className="block text-xs font-semibold text-[#C7DFD4]">নিবন্ধিত মোবাইল নম্বর</label>
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                <label className="block text-xs font-semibold text-[#C7DFD4]">Admin-এর দেওয়া একবার-ব্যবহারযোগ্য Reset Grant</label>
                <input required autoComplete="off" value={recoveryGrantToken} onChange={(e) => setRecoveryGrantToken(e.target.value)} placeholder="Reset Grant Token" className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4] font-mono" />
                <label className="block text-xs font-semibold text-[#C7DFD4]">নতুন পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)</label>
                <input type="password" required minLength={10} autoComplete="new-password" value={recoveryNewPassword} onChange={(e) => setRecoveryNewPassword(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                <p className="text-[11px] text-amber-200">Reset Grant ১৫ মিনিটে মেয়াদোত্তীর্ণ হবে এবং একবারই ব্যবহার করা যাবে। এটি OTP নয়।</p>
                <button type="submit" disabled={loading} className="w-full py-2.5 text-sm font-bold text-[#05241B] bg-[#7DE0C1] rounded-xl">{loading ? 'যাচাই হচ্ছে…' : 'Reset Grant দিয়ে পাসওয়ার্ড পরিবর্তন'}</button>
              </form>
            ) : (
              <>
              <form onSubmit={handleRecovery} className="space-y-3">
                <label htmlFor="rec-phone" className="block text-xs font-semibold text-[#C7DFD4]">নিবন্ধিত মোবাইল নম্বর</label>
                <input id="rec-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                <label htmlFor="rec-reason" className="block text-xs font-semibold text-[#C7DFD4]">সহায়তার কারণ (গোপন তথ্য লিখবেন না)</label>
                <textarea id="rec-reason" rows={3} value={recoveryReason} onChange={(e) => setRecoveryReason(e.target.value)} placeholder="আপনার পরিচয় যাচাইয়ের জন্য সহায়ক সাধারণ তথ্য লিখুন" className="w-full px-3.5 py-2 text-sm bg-[#0D261D] border border-[#235643] rounded-xl text-[#F1F7F4]" />
                <button type="submit" disabled={loading} className="w-full py-2.5 text-sm font-bold text-[#05241B] bg-[#7DE0C1] rounded-xl">Creator/Admin সহায়তার অনুরোধ পাঠান</button>
              </form>
              {recoveryTrackingToken && (
                <div className="rounded-xl border border-emerald-700/50 bg-[#081D16] p-3 space-y-2">
                  <div className="text-xs font-bold text-emerald-200">আপনার Recovery Status Tracking Token</div>
                  <code className="block break-all rounded bg-[#061812] p-2 text-[11px] text-white select-all">{recoveryTrackingToken}</code>
                  <button type="button" onClick={() => { void navigator.clipboard?.writeText(recoveryTrackingToken); }} className="min-h-10 rounded-lg border border-[#39765D] px-3 py-2 text-xs text-[#C7DFD4]">Tracking Token কপি করুন</button>
                  <button type="button" disabled={loading} onClick={() => void handleCheckRecoveryStatus()} className="min-h-10 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">{loading ? 'লোড হচ্ছে…' : 'অনুরোধের অবস্থা দেখুন'}</button>
                  {recoveryTrackingStatus && (
                    <div className="rounded-lg bg-[#0D261D] p-2 text-xs text-[#C7DFD4] space-y-1">
                      <div>অবস্থা: <strong>{recoveryTrackingStatus.status}</strong></div>
                      <div>{recoveryTrackingStatus.message}</div>
                      {recoveryTrackingStatus.reviewNotes && <div>Review Note: {recoveryTrackingStatus.reviewNotes}</div>}
                      {recoveryTrackingStatus.grantExpiresAt && <div>Grant মেয়াদ: {new Date(recoveryTrackingStatus.grantExpiresAt).toLocaleString('bn-BD')}</div>}
                    </div>
                  )}
                  <p className="text-[11px] text-amber-200">এই Token শুধু Status দেখায়; Password Reset করতে Admin-এর স্বাধীন যাচাইয়ের পর পাওয়া আলাদা Reset Grant লাগবে। Token নিরাপদে রাখুন।</p>
                </div>
              )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
