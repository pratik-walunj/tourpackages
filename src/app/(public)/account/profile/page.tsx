import { ActionForm, FInput, FSelect, FTextarea } from "@/components/ui/action-form";
import { HOTEL_CATEGORIES, INTERESTS } from "@/config/site";
import { changePassword, updatePreferences, updateProfile } from "@/features/customers/actions";
import { requireCustomer } from "@/lib/auth/session";

type Prefs = { interests?: string[]; hotel?: string; budget?: string; meal?: string; notes?: string };
export default async function Profile() {
  const { customer, email } = await requireCustomer("/account/profile");
  const p = (customer.preferences ?? {}) as Prefs;
  return (
    <><h1 className="mb-6 text-3xl">Profile</h1>
      <div className="space-y-6">
        <section className="card p-6"><h2 className="mb-4 text-xl">Your details</h2><ActionForm action={updateProfile} submit="Save details" className="grid gap-4 sm:grid-cols-2 [&>div:last-child]:sm:col-span-2"><FInput name="name" label="Full name" defaultValue={customer.name} autoComplete="name" /><FInput name="phone" label="Mobile number" type="tel" defaultValue={customer.phone ?? ""} autoComplete="tel" /><FInput name="city" label="City" optional defaultValue={customer.city ?? ""} autoComplete="address-level2" /><div><p className="mb-1 text-sm font-semibold text-navy">Email</p><p className="py-2.5">{email}</p></div></ActionForm></section>
        <section className="card p-6"><h2 className="text-xl">Travel preferences</h2><p className="mb-4 text-muted">We use these to suggest trips when you ask us for a plan.</p><ActionForm action={updatePreferences} submit="Save preferences">
          <fieldset><legend className="mb-2 text-sm font-semibold text-navy">Interests</legend><div className="flex flex-wrap gap-2">{Object.entries(INTERESTS).map(([k, l]) => <label key={k} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white"><input type="checkbox" name="interests" value={k} defaultChecked={p.interests?.includes(k)} className="size-4 accent-orange" />{l}</label>)}</div></fieldset>
          <div className="grid gap-4 sm:grid-cols-3"><FSelect name="hotel" label="Hotels" optional defaultValue={p.hotel}><option value="">No preference</option>{Object.values(HOTEL_CATEGORIES).map((h) => <option key={h}>{h}</option>)}</FSelect><FInput name="budget" label="Usual budget per person" optional defaultValue={p.budget} /><FSelect name="meal" label="Meals" optional defaultValue={p.meal}><option value="">No preference</option>{["Vegetarian", "Jain", "Non-vegetarian", "Vegan"].map((h) => <option key={h}>{h}</option>)}</FSelect></div>
          <FTextarea name="notes" label="Anything else" optional hint="For example, ground-floor rooms or short drives" defaultValue={p.notes} /></ActionForm></section>
        <section className="card max-w-lg p-6"><h2 className="mb-4 text-xl">Change password</h2><ActionForm action={changePassword} submit="Change password" resetOnSuccess><FInput name="current" label="Current password" type="password" autoComplete="current-password" /><FInput name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" /></ActionForm></section>
      </div></>
  );
}
