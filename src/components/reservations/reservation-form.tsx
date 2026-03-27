"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  UserPlus,
} from "lucide-react";
import { formatCents } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface PropertyOption {
  id: string;
  code: string;
  titleEn: string;
}

interface IntegratorOption {
  id: string;
  name: string;
  color: string;
}

interface GuestResult {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
}

interface QuoteResult {
  nights: number;
  dailyRates: Record<string, number>;
  accommodationBase: number;
  accommodationTotal: number;
  salesTaxOnAccommodation: number;
  touristTaxOnAccommodation: number;
  houseTotal: number;
  reservationTotal: number;
  servicesTotals: {
    title?: string;
    finalAmount: number;
    total: number;
  }[];
}

interface ReservationFormProps {
  properties: PropertyOption[];
  integrators: IntegratorOption[];
  defaultPropertyId?: string;
  defaultCheckin?: string;
}

type Step = 1 | 2 | 3 | 4;

export function ReservationForm({
  properties,
  integrators,
  defaultPropertyId,
  defaultCheckin,
}: ReservationFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [saving, setSaving] = useState(false);

  // Step 1: Guest
  const [guestSearch, setGuestSearch] = useState("");
  const [guestResults, setGuestResults] = useState<GuestResult[]>([]);
  const [selectedGuest, setSelectedGuest] = useState<GuestResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [creatingGuest, setCreatingGuest] = useState(false);
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestEmail, setNewGuestEmail] = useState("");
  const [newGuestPhone, setNewGuestPhone] = useState("");

  // Step 2: Property, dates, channel
  const [propertyId, setPropertyId] = useState(defaultPropertyId ?? "");
  const [checkin, setCheckin] = useState(defaultCheckin ?? "");
  const [checkout, setCheckout] = useState("");
  const [integratorId, setIntegratorId] = useState("");
  const [reservationType, setReservationType] = useState("GUEST");

  // Step 3: Pricing
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  // Step 4: Notes
  const [internalNotes, setInternalNotes] = useState("");
  const [doorCode, setDoorCode] = useState("");

  // Guest search with debounce
  useEffect(() => {
    if (guestSearch.length < 2) {
      setGuestResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/reservations?search=${encodeURIComponent(guestSearch)}&pageSize=5`
        );
        const json = await res.json();
        if (json.success && json.data?.items) {
          // Extract unique guests from reservation results
          const guests = new Map<string, GuestResult>();
          for (const item of json.data.items) {
            if (item.guestName && item.guestName !== "N/A") {
              guests.set(item.guestName, {
                id: "", // Will need to be resolved
                name: item.guestName,
                email: item.guestEmail,
                phone: null,
              });
            }
          }
          setGuestResults(Array.from(guests.values()));
        }
      } catch {
        // Ignore search errors
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [guestSearch]);

  // Fetch quote when dates and property change
  const fetchQuote = useCallback(async () => {
    if (!propertyId || !checkin || !checkout) return;

    setLoadingQuote(true);
    try {
      const params = new URLSearchParams({
        propertyId,
        checkin,
        checkout,
      });
      if (integratorId) params.set("integratorId", integratorId);

      const res = await fetch(`/api/calendar/quote?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setQuote(json.data);
      }
    } catch (err) {
      console.error("Quote fetch error:", err);
    } finally {
      setLoadingQuote(false);
    }
  }, [propertyId, checkin, checkout, integratorId]);

  useEffect(() => {
    if (step === 3) {
      fetchQuote();
    }
  }, [step, fetchQuote]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          guestId: selectedGuest?.id || null,
          integratorId: integratorId || null,
          checkin,
          checkout,
          type: reservationType,
          internalNotes,
          doorCode,
        }),
      });

      const json = await res.json();
      if (json.success && json.data?.id) {
        router.push(`/reservations/${json.data.id}`);
      }
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setSaving(false);
    }
  };

  const canProceedStep1 = selectedGuest !== null || creatingGuest;
  const canProceedStep2 = propertyId && checkin && checkout;
  const canProceedStep3 = quote !== null;

  const selectedProperty = properties.find((p) => p.id === propertyId);
  const selectedIntegrator = integrators.find((i) => i.id === integratorId);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                step === s
                  ? "bg-primary text-primary-foreground"
                  : step > s
                    ? "bg-primary/20 text-primary"
                    : "bg-muted text-muted-foreground"
              )}
            >
              {s}
            </div>
            <span
              className={cn(
                "text-sm hidden sm:inline",
                step === s ? "font-medium" : "text-muted-foreground"
              )}
            >
              {s === 1
                ? "Guest"
                : s === 2
                  ? "Details"
                  : s === 3
                    ? "Pricing"
                    : "Review"}
            </span>
            {s < 4 && (
              <div className="w-8 h-px bg-border hidden sm:block" />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Guest */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Select or Create Guest</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!creatingGuest ? (
              <>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search guest by name or email..."
                    value={guestSearch}
                    onChange={(e) => setGuestSearch(e.target.value)}
                    className="pl-9"
                  />
                  {searching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin" />
                  )}
                </div>

                {guestResults.length > 0 && (
                  <div className="border rounded-md divide-y">
                    {guestResults.map((guest, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "p-3 cursor-pointer hover:bg-muted/50",
                          selectedGuest?.name === guest.name && "bg-primary/5"
                        )}
                        onClick={() => setSelectedGuest(guest)}
                      >
                        <div className="font-medium text-sm">{guest.name}</div>
                        {guest.email && (
                          <div className="text-xs text-muted-foreground">
                            {guest.email}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {selectedGuest && (
                  <div className="p-3 bg-primary/5 rounded-md">
                    <div className="text-sm font-medium">
                      Selected: {selectedGuest.name}
                    </div>
                    {selectedGuest.email && (
                      <div className="text-xs text-muted-foreground">
                        {selectedGuest.email}
                      </div>
                    )}
                  </div>
                )}

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setCreatingGuest(true)}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Create New Guest
                </Button>
              </>
            ) : (
              <div className="space-y-3">
                <div>
                  <Label>Name *</Label>
                  <Input
                    value={newGuestName}
                    onChange={(e) => setNewGuestName(e.target.value)}
                    placeholder="Guest full name"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={newGuestEmail}
                    onChange={(e) => setNewGuestEmail(e.target.value)}
                    placeholder="guest@email.com"
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={newGuestPhone}
                    onChange={(e) => setNewGuestPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setCreatingGuest(false)}
                  >
                    Back to Search
                  </Button>
                  <Button
                    onClick={() => {
                      setSelectedGuest({
                        id: "",
                        name: newGuestName,
                        email: newGuestEmail || null,
                        phone: newGuestPhone || null,
                      });
                    }}
                    disabled={!newGuestName.trim()}
                  >
                    Use This Guest
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 2: Property, Dates, Channel */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Reservation Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Property *</Label>
              <Select value={propertyId} onValueChange={setPropertyId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {properties.map((prop) => (
                    <SelectItem key={prop.id} value={prop.id}>
                      {prop.code} - {prop.titleEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Check-in *</Label>
                <Input
                  type="date"
                  value={checkin}
                  onChange={(e) => setCheckin(e.target.value)}
                />
              </div>
              <div>
                <Label>Check-out *</Label>
                <Input
                  type="date"
                  value={checkout}
                  onChange={(e) => setCheckout(e.target.value)}
                  min={checkin}
                />
              </div>
            </div>

            <div>
              <Label>Channel / Integrator</Label>
              <Select value={integratorId} onValueChange={setIntegratorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select channel (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {integrators.map((intg) => (
                    <SelectItem key={intg.id} value={intg.id}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded"
                          style={{ backgroundColor: intg.color }}
                        />
                        {intg.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Reservation Type</Label>
              <Select
                value={reservationType}
                onValueChange={setReservationType}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GUEST">Guest Reservation</SelectItem>
                  <SelectItem value="OWNER_BOOKING">Owner Booking</SelectItem>
                  <SelectItem value="OWNER_STAYING">Owner Staying</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Pricing */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Pricing Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingQuote ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                Calculating pricing...
              </div>
            ) : quote ? (
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Accommodation ({quote.nights} nights)</span>
                  <span>{formatCents(quote.accommodationBase)}</span>
                </div>

                {/* Daily rates */}
                <div className="border rounded-md p-3 space-y-1 max-h-48 overflow-y-auto">
                  {Object.entries(quote.dailyRates)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([date, rate]) => (
                      <div
                        key={date}
                        className="flex justify-between text-xs text-muted-foreground"
                      >
                        <span>{date}</span>
                        <span>{formatCents(rate as number)}</span>
                      </div>
                    ))}
                </div>

                <div className="flex justify-between text-sm">
                  <span>
                    Sales Tax ({((quote.salesTaxOnAccommodation / quote.accommodationTotal) * 100 || 0).toFixed(1)}%)
                  </span>
                  <span>{formatCents(quote.salesTaxOnAccommodation)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>
                    Tourist Tax ({((quote.touristTaxOnAccommodation / quote.accommodationTotal) * 100 || 0).toFixed(1)}%)
                  </span>
                  <span>{formatCents(quote.touristTaxOnAccommodation)}</span>
                </div>

                {quote.servicesTotals.length > 0 && (
                  <div className="border-t pt-2 space-y-1">
                    <h4 className="text-sm font-medium">Default Services</h4>
                    {quote.servicesTotals.map((svc, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between text-sm"
                      >
                        <span>{svc.title ?? "Service"}</span>
                        <span>{formatCents(svc.total)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t pt-2 flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatCents(quote.reservationTotal)}</span>
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">
                Unable to calculate pricing. Please go back and verify dates.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Review */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>Review & Save</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Guest</Label>
                <p className="font-medium">{selectedGuest?.name ?? "N/A"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Property</Label>
                <p className="font-medium">
                  {selectedProperty
                    ? `${selectedProperty.code} - ${selectedProperty.titleEn}`
                    : "N/A"}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Check-in</Label>
                <p className="font-medium">{checkin}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Check-out</Label>
                <p className="font-medium">{checkout}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Channel</Label>
                <p className="font-medium">
                  {selectedIntegrator?.name ?? "Direct"}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Total</Label>
                <p className="font-semibold text-lg">
                  {quote ? formatCents(quote.reservationTotal) : "--"}
                </p>
              </div>
            </div>

            <div>
              <Label>Internal Notes</Label>
              <Textarea
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Internal notes (not visible to guest)..."
              />
            </div>

            <div>
              <Label>Door Code</Label>
              <Input
                value={doorCode}
                onChange={(e) => setDoorCode(e.target.value)}
                placeholder="e.g. 1234"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => {
            if (step === 1) {
              router.push("/reservations");
            } else {
              setStep((s) => (s - 1) as Step);
            }
          }}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          {step === 1 ? "Cancel" : "Back"}
        </Button>

        {step < 4 ? (
          <Button
            onClick={() => setStep((s) => (s + 1) as Step)}
            disabled={
              (step === 1 && !canProceedStep1) ||
              (step === 2 && !canProceedStep2) ||
              (step === 3 && !canProceedStep3)
            }
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Create Reservation"
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
