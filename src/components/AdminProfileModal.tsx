import { BadgeCheck, MapPin, Phone, Save, Store, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProfileImagePicker } from './ProfileImagePicker';
import { RegistrationLocationSelector, type RegistrationAddressParts } from './RegistrationLocationSelector';
import { api } from '../lib/api';
import type { ProviderProfile, UserAccount, ServiceCategory } from '../lib/types';

interface AdminProfileModalProps {
  user: UserAccount | null;
  provider: ProviderProfile | null;
  categories: ServiceCategory[];
  onClose: () => void;
  onUserUpdated: (user: UserAccount) => void;
  onProviderUpdated?: () => void;
}

const valueOrDash = (value?: string | number | null) =>
  value === undefined || value === null || value === '' ? 'তথ্য দেওয়া হয়নি' : String(value);

export function AdminProfileModal({ user, provider, categories, onClose, onUserUpdated, onProviderUpdated }: AdminProfileModalProps) {
  const [editingUser, setEditingUser] = useState(false);
  const [editName, setEditName] = useState(user?.fullName || '');
  const [editPhone, setEditPhone] = useState(user?.phoneNormalized || '');
  const [editMobileNumbers, setEditMobileNumbers] = useState<string[]>([...(user?.mobileNumbers || []), '', '', '', ''].slice(0, 4));
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editProfileImageUrl, setEditProfileImageUrl] = useState(user?.profileImageUrl || '');
  const [editDetails, setEditDetails] = useState({ shopName:user?.shopName||'', shopType:user?.shopType||'', detailedAddress:user?.detailedAddress||'', divisionId:user?.divisionId||'', districtId:user?.districtId||'', upazilaId:user?.upazilaId||'', policeStationId:user?.policeStationId||'', policeStationName:user?.policeStationName||'', municipalityId:user?.municipalityId||'', cityCorporationId:user?.cityCorporationId||'', unionOrAreaId:user?.unionOrAreaId||'', wardId:user?.wardId||'', wardName:user?.wardName||'', localAreaName:user?.localAreaName||'', villageName:user?.villageName||'', stationName:user?.stationName||'', startingWage:String(user?.startingWage ?? ''), mapLat:String(user?.mapLat ?? ''), mapLng:String(user?.mapLng ?? '') });
  const [savingUser, setSavingUser] = useState(false);
  const [userCoordinatesChanged, setUserCoordinatesChanged] = useState(false);
  const [editingProvider, setEditingProvider] = useState(false);
  const [providerName, setProviderName] = useState(provider?.displayName || '');
  const [providerOwner, setProviderOwner] = useState(provider?.ownerName || '');
  const [providerShopType, setProviderShopType] = useState(provider?.shopType || '');
  const [providerPhone, setProviderPhone] = useState(provider?.phoneNormalized || '');
  const [providerPhones, setProviderPhones] = useState<string[]>([...(provider?.additionalPhones || []), '', '', '', ''].slice(0,4));
  const [providerImage, setProviderImage] = useState(provider?.profileImageUrl || '');
  const [providerAddress, setProviderAddress] = useState(provider?.addressBn || '');
  const [providerDetailedAddress, setProviderDetailedAddress] = useState(user?.detailedAddress || provider?.detailedAddress || '');
  const [providerAddressParts, setProviderAddressParts] = useState<RegistrationAddressParts>({ divisionId:user?.divisionId||provider?.divisionId||'', districtId:user?.districtId||provider?.districtId||'', upazilaId:user?.upazilaId||provider?.upazilaId||'', policeStationId:user?.policeStationId||provider?.policeStationId||'', policeStationName:user?.policeStationName||provider?.policeStationName||'', cityCorporationId:user?.cityCorporationId||provider?.cityCorporationId||'', unionOrAreaId:user?.unionOrAreaId||provider?.unionOrAreaId||'', municipalityId:user?.municipalityId||provider?.municipalityId||'', wardId:user?.wardId||provider?.wardId||'', wardName:user?.wardName||provider?.wardName||'', localAreaName:user?.localAreaName||provider?.localAreaName||'', villageName:user?.villageName||provider?.villageName||'', stationName:user?.stationName||provider?.stationName||'' });
  const [providerBio, setProviderBio] = useState(provider?.bioBn || '');
  const [providerSkills, setProviderSkills] = useState((provider?.skills || []).join(', '));
  const [providerCategories, setProviderCategories] = useState<string[]>(provider?.categoryIds || []);
  const [providerMode, setProviderMode] = useState<ProviderProfile['serviceMode']>(provider?.serviceMode || 'both');
  const [providerExperience, setProviderExperience] = useState(String(provider?.experienceYears || 0));
  const [providerRate, setProviderRate] = useState(String(provider?.baseRate || 0));
  const [providerTravelFee, setProviderTravelFee] = useState(String(provider?.travelFeeBase || 0));
  const [providerRadius, setProviderRadius] = useState(String(provider?.maxTravelRadiusKm || 0));
  const [providerHours, setProviderHours] = useState(provider?.openingHours || '');
  const [providerLat, setProviderLat] = useState(provider?.coordinateAccuracy === 'gps' || provider?.coordinateAccuracy === 'area' ? String(provider.lat) : '');
  const [providerCoordinatesChanged, setProviderCoordinatesChanged] = useState(false);
  const [providerCoordinatePrecision, setProviderCoordinatePrecision] = useState<'exact' | 'area'>('exact');
  const [providerLng, setProviderLng] = useState(provider?.coordinateAccuracy === 'gps' || provider?.coordinateAccuracy === 'area' ? String(provider.lng) : '');
  const [providerAvailable, setProviderAvailable] = useState(Boolean(provider?.availableNow));
  const [savingProvider, setSavingProvider] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  useEffect(() => {
    setEditName(user?.fullName || '');
    setEditPhone(user?.phoneNormalized || '');
    setEditMobileNumbers([...(user?.mobileNumbers || []), '', '', '', ''].slice(0, 4));
    setEditEmail(user?.email || '');
    setEditProfileImageUrl(user?.profileImageUrl || '');
    setEditDetails({ shopName:user?.shopName||'', shopType:user?.shopType||'', detailedAddress:user?.detailedAddress||'', divisionId:user?.divisionId||'', districtId:user?.districtId||'', upazilaId:user?.upazilaId||'', policeStationId:user?.policeStationId||'', policeStationName:user?.policeStationName||'', municipalityId:user?.municipalityId||'', cityCorporationId:user?.cityCorporationId||'', unionOrAreaId:user?.unionOrAreaId||'', wardId:user?.wardId||'', wardName:user?.wardName||'', localAreaName:user?.localAreaName||'', villageName:user?.villageName||'', stationName:user?.stationName||'', startingWage:String(user?.startingWage ?? ''), mapLat:String(user?.mapLat ?? ''), mapLng:String(user?.mapLng ?? '') });
    setEditingUser(false);
    setUserCoordinatesChanged(false);
    setProviderName(provider?.displayName || '');
    setProviderOwner(provider?.ownerName || '');
    setProviderShopType(provider?.shopType || '');
    setProviderPhone(provider?.phoneNormalized || '');
    setProviderPhones([...(provider?.additionalPhones || []), '', '', '', ''].slice(0,4));
    setProviderImage(provider?.profileImageUrl || '');
    setProviderAddress(provider?.addressBn || '');
    setProviderDetailedAddress(user?.detailedAddress || provider?.detailedAddress || '');
    setProviderAddressParts({ divisionId:user?.divisionId||provider?.divisionId||'', districtId:user?.districtId||provider?.districtId||'', upazilaId:user?.upazilaId||provider?.upazilaId||'', policeStationId:user?.policeStationId||provider?.policeStationId||'', policeStationName:user?.policeStationName||provider?.policeStationName||'', cityCorporationId:user?.cityCorporationId||provider?.cityCorporationId||'', unionOrAreaId:user?.unionOrAreaId||provider?.unionOrAreaId||'', municipalityId:user?.municipalityId||provider?.municipalityId||'', wardId:user?.wardId||provider?.wardId||'', wardName:user?.wardName||provider?.wardName||'', localAreaName:user?.localAreaName||provider?.localAreaName||'', villageName:user?.villageName||provider?.villageName||'', stationName:user?.stationName||provider?.stationName||'' });
    setProviderBio(provider?.bioBn || '');
    setProviderSkills((provider?.skills || []).join(', '));
    setProviderCategories(provider?.categoryIds || []);
    setProviderMode(provider?.serviceMode || 'both');
    setProviderExperience(String(provider?.experienceYears || 0));
    setProviderRate(String(provider?.baseRate || 0));
    setProviderTravelFee(String(provider?.travelFeeBase || 0));
    setProviderRadius(String(provider?.maxTravelRadiusKm || 0));
    setProviderHours(provider?.openingHours || '');
    setProviderLat(provider?.coordinateAccuracy === 'gps' || provider?.coordinateAccuracy === 'area' ? String(provider.lat) : '');
    setProviderCoordinatesChanged(false);
    setProviderCoordinatePrecision(provider?.mapLocationPrecision === 'area' || provider?.coordinateAccuracy === 'area' ? 'area' : 'exact');
    setProviderLng(provider?.coordinateAccuracy === 'gps' || provider?.coordinateAccuracy === 'area' ? String(provider.lng) : '');
    setProviderAvailable(Boolean(provider?.availableNow));
    setEditingProvider(false);
    setSaveError('');
    setSaveNotice('');
  }, [user, provider]);

  async function saveUserProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSavingUser(true);
    setSaveError('');
    setSaveNotice('');
    try {
      const phoneNumbers = [editPhone, ...editMobileNumbers].map((value) => value.trim()).filter(Boolean);
      if (!editPhone.trim()) throw new Error('প্রধান মোবাইল নম্বর আবশ্যক।');
      if (phoneNumbers.length > 5) throw new Error('প্রধান নম্বরসহ সর্বোচ্চ ৫টি মোবাইল নম্বর দেওয়া যাবে।');
      const normalizePhone = (value: string) => value.replace(/[\s()-]/g, '').replace(/^\+?88/, '');
      const normalizedPhones = phoneNumbers.map(normalizePhone);
      if (normalizedPhones.some((value) => !/^01[3-9]\d{8}$/.test(value))) throw new Error('প্রতিটি মোবাইল নম্বর ১১ সংখ্যার বাংলাদেশি নম্বর হতে হবে।');
      if (new Set(normalizedPhones).size !== normalizedPhones.length) throw new Error('একই মোবাইল নম্বর একাধিকবার দেওয়া যাবে না।');
      const addressFields = ['divisionId','districtId','upazilaId','policeStationId','policeStationName','municipalityId','cityCorporationId','unionOrAreaId','wardId','wardName','localAreaName','villageName','stationName','detailedAddress'] as const;
      const addressChanged = addressFields.some((key) => String(editDetails[key] || '') !== String((user as any)?.[key] || ''));
      const keepUserCoordinates = userCoordinatesChanged || !addressChanged;
      const latitude = !keepUserCoordinates || editDetails.mapLat.trim() === '' ? null : Number(editDetails.mapLat);
      const longitude = !keepUserCoordinates || editDetails.mapLng.trim() === '' ? null : Number(editDetails.mapLng);
      if ((latitude === null) !== (longitude === null) || (latitude !== null && (!Number.isFinite(latitude) || latitude < 20.5 || latitude > 26.8 || !Number.isFinite(longitude) || longitude! < 88 || longitude! > 93 || (latitude === 0 && longitude === 0)))) throw new Error('সঠিক Latitude ও Longitude দিন; অনিশ্চিত হলে দুটি ঘরই খালি রাখুন।');
      const result = await api.adminUpdateUser(user.id, {
        fullName: editName.trim(),
        phone: editPhone.trim(),
        mobileNumbers: editMobileNumbers.map((value) => value.trim()).filter(Boolean),
        email: editEmail.trim() || undefined,
        profileImageUrl: editProfileImageUrl,
        ...editDetails,
        startingWage: editDetails.startingWage === '' ? null : Number(editDetails.startingWage),
        mapLat: !keepUserCoordinates || editDetails.mapLat === '' ? null : Number(editDetails.mapLat),
        mapLng: !keepUserCoordinates || editDetails.mapLng === '' ? null : Number(editDetails.mapLng),
      });
      onUserUpdated(result.user);
      setEditingUser(false);
      setSaveNotice('ব্যবহারকারীর প্রোফাইল আপডেট হয়েছে।');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'প্রোফাইল আপডেট করা যায়নি।');
    } finally {
      setSavingUser(false);
    }
  }

  async function saveProviderProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!provider) return;
    setSavingProvider(true); setSaveError(''); setSaveNotice('');
    try {
      const phoneNumbers = [providerPhone, ...providerPhones].map((value) => value.trim()).filter(Boolean);
      if (!providerPhone.trim()) throw new Error('প্রধান মোবাইল নম্বর আবশ্যক।');
      if (phoneNumbers.length > 5) throw new Error('প্রধান নম্বরসহ সর্বোচ্চ ৫টি মোবাইল নম্বর দেওয়া যাবে।');
      const normalizePhone = (value: string) => value.replace(/[\s()-]/g, '').replace(/^\+?88/, '');
      const normalizedPhones = phoneNumbers.map(normalizePhone);
      if (normalizedPhones.some((value) => !/^01[3-9]\d{8}$/.test(value))) throw new Error('প্রতিটি মোবাইল নম্বর ১১ সংখ্যার বাংলাদেশি নম্বর হতে হবে।');
      if (new Set(normalizedPhones).size !== normalizedPhones.length) throw new Error('একই মোবাইল নম্বর একাধিকবার দেওয়া যাবে না।');
      const addressKeys = ['divisionId','districtId','upazilaId','policeStationId','policeStationName','cityCorporationId','unionOrAreaId','municipalityId','wardId','wardName','localAreaName','villageName','stationName'] as const;
      const addressChanged = providerAddress.trim() !== (provider.addressBn || '').trim() || providerDetailedAddress.trim() !== (user?.detailedAddress || provider.detailedAddress || '').trim() || addressKeys.some(key => String(providerAddressParts[key] || '') !== String((user as any)?.[key] || (provider as any)?.[key] || ''));
      const keepOrReplaceCoordinates = providerCoordinatesChanged || !addressChanged;
      const lat = keepOrReplaceCoordinates && providerLat.trim() ? Number(providerLat) : undefined;
      const lng = keepOrReplaceCoordinates && providerLng.trim() ? Number(providerLng) : undefined;
      if ((lat === undefined) !== (lng === undefined) || (lat !== undefined && (!Number.isFinite(lat) || lat < 20.5 || lat > 26.8 || !Number.isFinite(lng) || (lng as number) < 88 || (lng as number) > 93 || (lat === 0 && lng === 0)))) throw new Error('সঠিক Latitude ও Longitude দিন; অনিশ্চিত হলে দুটি ঘরই খালি রাখুন।');
      await api.adminUpdateProvider(provider.id, {
        entityKind: provider.entityKind, displayName: providerName.trim(), ownerName: providerOwner.trim(),
        shopType: providerShopType.trim(), phone: providerPhone.trim(),
        additionalPhones: providerPhones.map((value) => value.trim()).filter(Boolean),
        profileImageUrl: providerImage, addressBn: providerAddress.trim(),
        detailedAddress: providerDetailedAddress.trim(),
        ...providerAddressParts,
        bioBn: providerBio,
        skills: providerSkills.split(',').map((value) => value.trim()).filter(Boolean),
        categoryIds: providerCategories, serviceMode: providerMode,
        experienceYears: Number(providerExperience) || 0, baseRate: Number(providerRate) || 0,
        travelFeeBase: Number(providerTravelFee) || 0, maxTravelRadiusKm: Number(providerRadius) || 0,
        openingHours: providerHours, availableNow: providerAvailable,
        ...(lat !== undefined && lng !== undefined ? { lat, lng, mapLocationPrecision: providerCoordinatePrecision, clearCoordinates: false } : { clearCoordinates: true }),
      });
      setEditingProvider(false); setSaveNotice('সেবা প্রদানকারীর তথ্য সংরক্ষণ হয়েছে।'); onProviderUpdated?.();
    } catch (error) { setSaveError(error instanceof Error ? error.message : 'সেবা প্রোফাইল সংরক্ষণ করা যায়নি।'); }
    finally { setSavingProvider(false); }
  }

  if (!user && !provider) return null;
  const categoryNames = provider?.categoryIds
    .map((id) => categories.find((category) => category.id === id)?.nameBn)
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" role="dialog" aria-modal="true" aria-label="ব্যবহারকারীর প্রোফাইল">
      <section className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#235643] bg-[#0D261D] text-[#F1F7F4] shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#235643] bg-[#081D16] px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-bold text-base">পূর্ণাঙ্গ প্রোফাইল</h2>
            <p className="text-[11px] text-[#9CC0B1]">শুধু অনুমোদিত Admin / Creator দেখতে পারবেন</p>
          </div>
          <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="rounded-lg p-2 text-[#BBD6CB] hover:bg-[#173C2E]"><X className="h-5 w-5" /></button>
        </header>

        <div className="space-y-4 p-4 sm:p-5">
          {user && (
            <section className="rounded-xl border border-[#235643] bg-[#081D16] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-full bg-[#164B37]"><UserRound className="h-5 w-5 text-[#7DE0C1]" /></div>
                <div className="min-w-0">
                  <h3 className="font-bold">{user.fullName}</h3>
                  <p className="text-xs text-[#9CC0B1]">{user.role} · {user.accountStatus}</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div><p className="text-[11px] text-[#8BB3A3]">প্রধান মোবাইল</p><p className="flex items-center gap-2 break-all"><Phone className="h-3.5 w-3.5" />{valueOrDash(user.phoneNormalized)}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">ইমেইল</p><p className="break-all">{valueOrDash(user.email)}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">ফোন যাচাই অবস্থা</p><p>{valueOrDash(user.phoneVerificationStatus)}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">অ্যাকাউন্ট তৈরি</p><p>{user.createdAt ? new Date(user.createdAt).toLocaleString('bn-BD') : 'তথ্য নেই'}</p></div>
                <div className="sm:col-span-2"><p className="text-[11px] text-[#8BB3A3]">User ID</p><p className="break-all font-mono text-xs">{user.id}</p></div>
              </div>
              {editingUser && (
                <form onSubmit={saveUserProfile} className="grid gap-3 border-t border-[#235643] pt-3">
                  <ProfileImagePicker value={editProfileImageUrl} onChange={setEditProfileImageUrl} label="ব্যবহারকারীর প্রোফাইল ছবি" />
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">পূর্ণ নাম
                    <input required minLength={2} value={editName} onChange={(event) => setEditName(event.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" />
                  </label>
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">মোবাইল নম্বর
                    <input required type="tel" value={editPhone} onChange={(event) => setEditPhone(event.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" />
                  </label>
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <p className="sm:col-span-2 text-xs font-semibold text-[#BBD6CB]">অতিরিক্ত মোবাইল নম্বর (ঐচ্ছিক, মূল নম্বরসহ সর্বোচ্চ ৫টি)</p>
                    {editMobileNumbers.map((value, index) => (
                      <input key={index} type="tel" inputMode="tel" value={value} maxLength={17}
                        onChange={(event) => setEditMobileNumbers((old) => old.map((item, i) => i === index ? event.target.value : item))}
                        placeholder={`বিকল্প নম্বর ${index + 1}`}
                        className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" />
                    ))}
                  </div>
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">ইমেইল (ঐচ্ছিক)
                    <input type="email" value={editEmail} onChange={(event) => setEditEmail(event.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" />
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {([
                      ['দোকান / প্রতিষ্ঠানের নাম','shopName'],['প্রতিষ্ঠানের ধরন','shopType'],
                      ['বিস্তারিত ঠিকানা','detailedAddress'],['শুরুর মজুরি (৳)','startingWage']
                    ] as const).map(([label,key]) => <label key={key} className="grid gap-1 text-xs text-[#BBD6CB]">{label}<input type={key==='startingWage'||key==='mapLat'||key==='mapLng'?'number':'text'} step={key==='mapLat'||key==='mapLng'?'any':undefined} value={editDetails[key]} onChange={event=>setEditDetails(old=>({...old,[key]:event.target.value}))} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label>)}
                  </div>
                  <RegistrationLocationSelector selected={null} onChange={()=>{}} initialParts={{ divisionId:editDetails.divisionId, districtId:editDetails.districtId, upazilaId:editDetails.upazilaId, policeStationId:editDetails.policeStationId, policeStationName:editDetails.policeStationName, cityCorporationId:editDetails.cityCorporationId, unionOrAreaId:editDetails.unionOrAreaId, municipalityId:editDetails.municipalityId, wardId:editDetails.wardId, wardName:editDetails.wardName, localAreaName:editDetails.localAreaName, villageName:editDetails.villageName, stationName:editDetails.stationName }} initialCoordinates={editDetails.mapLat && editDetails.mapLng && Number.isFinite(Number(editDetails.mapLat)) && Number.isFinite(Number(editDetails.mapLng)) && !(Number(editDetails.mapLat)===0 && Number(editDetails.mapLng)===0) ? {lat:Number(editDetails.mapLat),lng:Number(editDetails.mapLng)} : null} onAddressChange={parts=>{setEditDetails(old=>({...old,...parts}));setEditDetails(old=>({...old,mapLat:'',mapLng:''}));setUserCoordinatesChanged(false);}} onCoordinatesChange={(point)=>{setEditDetails(old=>({...old,mapLat:point?String(point.lat):'',mapLng:point?String(point.lng):''}));setUserCoordinatesChanged(Boolean(point));}} />
                  <p className="text-[11px] text-[#8BB3A3]">GPS অনিশ্চিত হলে কোনো coordinate সংরক্ষণ হবে না; ঠিকানা বদলালে পুরোনো GPS বাতিল হবে।</p>
                  {saveError && <p role="alert" className="text-xs text-rose-300">{saveError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button disabled={savingUser} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#7DE0C1] px-4 text-xs font-bold text-[#05241B] disabled:opacity-60"><Save className="h-4 w-4" />{savingUser ? 'সংরক্ষণ হচ্ছে…' : 'পরিবর্তন সংরক্ষণ'}</button>
                    <button type="button" onClick={() => { setEditingUser(false); setSaveError(''); }} className="min-h-10 rounded-lg border border-[#426C5A] px-4 text-xs text-[#D6EAE1]">বাতিল</button>
                  </div>
                </form>
              )}
              {saveNotice && <p role="status" className="text-xs text-emerald-300">{saveNotice}</p>}
              {!editingUser && <button type="button" onClick={() => { setEditingUser(true); setSaveNotice(''); }} className="min-h-10 rounded-lg border border-emerald-600/50 bg-[#164B37] px-4 text-xs font-bold text-[#B8F3DC]">ব্যবহারকারীর তথ্য সম্পাদনা</button>}
            </section>
          )}

          {provider && (
            <section className="rounded-xl border border-[#235643] bg-[#081D16] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-[#7DE0C1]" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">{provider.displayName}</h3>
                  <p className="text-xs text-[#9CC0B1]">{provider.entityKind === 'shop' ? 'প্রতিষ্ঠান / দোকান' : 'সেবা প্রদানকারী কর্মী / ব্যক্তি'}</p>
                </div>
                {provider.verificationStatus === 'verified' && <BadgeCheck className="h-5 w-5 text-emerald-400" />}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div><p className="text-[11px] text-[#8BB3A3]">মোবাইল</p><p>{valueOrDash(provider.phoneNormalized)}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">বিকল্প মোবাইল</p><p>{valueOrDash(provider.altPhone)}</p></div>
                <div className="sm:col-span-2"><p className="text-[11px] text-[#8BB3A3]">ঠিকানা</p><p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />{valueOrDash(provider.addressBn)}</p></div>
                <div className="sm:col-span-2"><p className="text-[11px] text-[#8BB3A3]">ক্যাটাগরি</p><p>{categoryNames || 'ক্যাটাগরি নির্ধারিত নয়'}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">সার্ভিস মোড</p><p>{valueOrDash(provider.serviceMode)}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">যাচাই অবস্থা</p><p>{valueOrDash(provider.verificationStatus)}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">অভিজ্ঞতা</p><p>{provider.experienceYears || 0} বছর</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">রেটিং / রিভিউ</p><p>{provider.ratingAvg || 0} / ৫ · {provider.reviewCount || 0}টি</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">মূল্য শুরু</p><p>৳{provider.baseRate || 0}</p></div>
                <div><p className="text-[11px] text-[#8BB3A3]">কাজের সময়</p><p>{valueOrDash(provider.openingHours)}</p></div>
                <div className="sm:col-span-2"><p className="text-[11px] text-[#8BB3A3]">পরিচিতি</p><p className="whitespace-pre-wrap">{valueOrDash(provider.bioBn)}</p></div>
                <div className="sm:col-span-2"><p className="text-[11px] text-[#8BB3A3]">Provider ID</p><p className="break-all font-mono text-xs">{provider.id}</p></div>
                <div className="sm:col-span-2"><p className="text-[11px] text-[#8BB3A3]">User ID</p><p className="break-all font-mono text-xs">{provider.userId}</p></div>
              </div>
              {editingProvider && (
                <form onSubmit={saveProviderProfile} className="grid gap-3 border-t border-[#235643] pt-3">
                  <ProfileImagePicker value={providerImage} onChange={setProviderImage} label="প্রতিষ্ঠান / কর্মীর ছবি" />
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">নাম<input required minLength={2} value={providerName} onChange={e=>setProviderName(e.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label>
                  {provider.entityKind === 'shop' && <><label className="grid gap-1 text-xs text-[#BBD6CB]">দোকানের মালিকের নাম<input value={providerOwner} onChange={e=>setProviderOwner(e.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label><label className="grid gap-1 text-xs text-[#BBD6CB]">প্রতিষ্ঠানের ধরন<input value={providerShopType} onChange={e=>setProviderShopType(e.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label></>}
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">প্রধান মোবাইল<input required type="tel" value={providerPhone} onChange={e=>setProviderPhone(e.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label>
                  <div className="grid gap-2 sm:grid-cols-2"><p className="sm:col-span-2 text-xs text-[#BBD6CB]">অতিরিক্ত নম্বর (সর্বোচ্চ ৪টি)</p>{providerPhones.map((v,i)=><input key={i} type="tel" value={v} onChange={e=>setProviderPhones(old=>old.map((x,j)=>i===j?e.target.value:x))} placeholder={`বিকল্প নম্বর ${i+1}`} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" />)}</div>
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">পূর্ণ ঠিকানা<input value={providerAddress} onChange={e=>{setProviderAddress(e.target.value);setProviderLat('');setProviderLng('');setProviderCoordinatesChanged(false);}} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label>
                  <RegistrationLocationSelector selected={null} onChange={()=>{}} initialParts={providerAddressParts} initialCoordinates={(provider?.coordinateAccuracy === 'gps' || provider?.coordinateAccuracy === 'area') && Number.isFinite(provider.lat) && Number.isFinite(provider.lng) && !(provider.lat === 0 && provider.lng === 0) ? {lat:provider.lat,lng:provider.lng} : null} onAddressChange={parts=>{setProviderAddressParts(parts);setProviderLat('');setProviderLng('');setProviderCoordinatesChanged(false);}} onCoordinatesChange={(point, precision)=>{setProviderLat(point ? String(point.lat) : '');setProviderLng(point ? String(point.lng) : '');setProviderCoordinatePrecision(precision === 'area' ? 'area' : 'exact');setProviderCoordinatesChanged(Boolean(point));}} />
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">বিস্তারিত ঠিকানা<input value={providerDetailedAddress} onChange={e=>{setProviderDetailedAddress(e.target.value);setProviderLat('');setProviderLng('');setProviderCoordinatesChanged(false);}} placeholder="বাড়ি/হোল্ডিং, রাস্তা, দোকানের বিস্তারিত ঠিকানা" className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label>
                  <fieldset className="grid gap-2"><legend className="text-xs text-[#BBD6CB]">সেবার ক্যাটাগরি</legend><div className="grid grid-cols-2 gap-2">{categories.filter(x=>x.status==='active').map(cat=><label key={cat.id} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={providerCategories.includes(cat.id)} onChange={e=>setProviderCategories(old=>e.target.checked?[...old,cat.id]:old.filter(id=>id!==cat.id))} />{cat.nameBn}</label>)}</div></fieldset>
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">সেবা প্রদানের স্থান<select value={providerMode} onChange={e=>setProviderMode(e.target.value as ProviderProfile['serviceMode'])} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white"><option value="home">হোম সার্ভিস</option><option value="shop">দোকানে সেবা</option><option value="both">উভয়ই</option></select></label>
                  <div className="grid grid-cols-2 gap-2">{[['অভিজ্ঞতা (বছর)',providerExperience,setProviderExperience],['শুরুর মজুরি (৳)',providerRate,setProviderRate],['যাতায়াত ফি (৳)',providerTravelFee,setProviderTravelFee],['সেবা দূরত্ব (কিমি)',providerRadius,setProviderRadius]].map(([label,value,setter])=><label key={String(label)} className="grid gap-1 text-xs text-[#BBD6CB]">{String(label)}<input type="number" min="0" value={String(value)} onChange={e=>(setter as (v:string)=>void)(e.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label>)}</div>
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">কাজের সময়<input value={providerHours} onChange={e=>setProviderHours(e.target.value)} className="min-h-10 rounded-lg border border-[#235643] bg-[#102C21] px-3 text-sm text-white" /></label>
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">দক্ষতা<textarea rows={2} value={providerSkills} onChange={e=>setProviderSkills(e.target.value)} className="rounded-lg border border-[#235643] bg-[#102C21] px-3 py-2 text-sm text-white" /></label>
                  <label className="grid gap-1 text-xs text-[#BBD6CB]">পরিচিতি<textarea rows={3} value={providerBio} onChange={e=>setProviderBio(e.target.value)} className="rounded-lg border border-[#235643] bg-[#102C21] px-3 py-2 text-sm text-white" /></label>
                  <label className="flex items-center gap-2 text-xs text-[#BBD6CB]"><input type="checkbox" checked={providerAvailable} onChange={e=>setProviderAvailable(e.target.checked)} />এখন সেবা উপলব্ধ</label>
                  <div className="flex flex-wrap gap-2"><button disabled={savingProvider} className="min-h-10 rounded-lg bg-[#7DE0C1] px-4 text-xs font-bold text-[#05241B]">{savingProvider?'সংরক্ষণ হচ্ছে…':'সব পরিবর্তন সংরক্ষণ'}</button><button type="button" onClick={()=>setEditingProvider(false)} className="min-h-10 rounded-lg border border-[#426C5A] px-4 text-xs text-[#D6EAE1]">বাতিল</button></div>
                </form>
              )}
              {!editingProvider && <button type="button" onClick={()=>{setEditingProvider(true);setSaveError('');setSaveNotice('');}} className="min-h-10 rounded-lg border border-emerald-600/50 bg-[#164B37] px-4 text-xs font-bold text-[#B8F3DC]">প্রতিষ্ঠান / কর্মীর সকল তথ্য সম্পাদনা</button>}
              {provider.branches && provider.branches.length > 0 && (
                <div className="border-t border-[#235643] pt-3"><h4 className="mb-2 text-xs font-bold">শাখাসমূহ</h4>{provider.branches.map((branch) => <div key={branch.id} className="mb-2 rounded-lg bg-[#102C21] p-2 text-xs"><p className="font-semibold">{branch.name}</p><p className="text-[#BBD6CB]">{branch.address}</p><p className="text-[#8BB3A3]">{branch.openingHours}</p></div>)}</div>
              )}
            </section>
          )}
          <p className="text-[11px] leading-relaxed text-[#8BB3A3]">যে তথ্য সংরক্ষিত নেই, সেটি এখানে “তথ্য দেওয়া হয়নি” হিসেবে দেখানো হবে। এই স্ক্রিনে কোনো গোপন পাসওয়ার্ড বা ব্যক্তিগত নিরাপত্তা তথ্য দেখানো হয় না।</p>
        </div>
      </section>
    </div>
  );
}
