import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { useHotelTenant } from "../lib/hotelTenant";
import { useSupabaseAuth } from "../lib/supabase";

const HotelDetailsManagementPage = () => {
  const { tenant, loading: tenantLoading, error: tenantError } = useHotelTenant();
  const { session } = useSupabaseAuth();
  const [contact, setContact] = useState({ phone: "", email: "", address: "" });
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!tenant) return;
    setContact({
      phone: tenant.contactPhone || "",
      email: tenant.contactEmail || "",
      address: tenant.contactAddress || "",
    });
  }, [tenant]);

  useEffect(() => {
    if (!session?.access_token) return;
    fetch("/api/hotel-offers/manage/access", {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    })
      .then((response) => setAuthorized(response.ok))
      .catch(() => setAuthorized(false));
  }, [session?.access_token]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session?.access_token) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/hotel-details/manage", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" },
        body: JSON.stringify(contact),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || "Hotel details could not be saved.");
      setNotice("Hotel details saved. Reload the page to see them in the footer.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Hotel details could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  if (tenantLoading || authorized === null) {
    return <main className="container min-h-screen px-4 py-12" aria-busy="true"><div className="h-72 animate-pulse rounded-xl bg-muted" /></main>;
  }

  return <main className="container mx-auto min-h-screen max-w-3xl px-4 py-8">
    <Link to="/offers" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Back to offers</Link>
    <header className="mb-7"><h1 className="text-3xl font-bold text-sheraton-navy">Hotel contact details</h1><p className="mt-2 text-sm text-muted-foreground">These appear in the site footer for {tenant?.name || "this hotel"}. Leave a field empty to hide it.</p></header>
    {tenantError && <p role="alert" className="mb-4 rounded-md border border-destructive/30 p-4 text-sm text-destructive">{tenantError}</p>}
    {error && <p role="alert" className="mb-4 rounded-md border border-destructive/30 p-4 text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="mb-4 rounded-md border border-green-300 bg-green-50 p-4 text-sm text-green-900">{notice}</p>}
    {!authorized ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Only a hotel manager can edit these details.</p> : <Card>
      <CardHeader><CardTitle>Contact information</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={(event) => void save(event)} className="grid gap-4">
          <label className="space-y-2 text-sm">Phone<Input value={contact.phone} onChange={(event) => setContact((current) => ({ ...current, phone: event.target.value }))} placeholder="+256 000 000000" maxLength={40} /></label>
          <label className="space-y-2 text-sm">Email<Input type="email" value={contact.email} onChange={(event) => setContact((current) => ({ ...current, email: event.target.value }))} placeholder="reservations@hotel.example" maxLength={320} /></label>
          <label className="space-y-2 text-sm">Address<Input value={contact.address} onChange={(event) => setContact((current) => ({ ...current, address: event.target.value }))} placeholder="Street, city, country" maxLength={300} /></label>
          <div><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save contact details"}</Button></div>
        </form>
      </CardContent>
    </Card>}
  </main>;
};

export default HotelDetailsManagementPage;
