"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions/auth";
import { CATEGORIES, COUNTIES, MAX_PHOTO_BYTES, MAX_PHOTOS } from "@/lib/constants";
import type { Listing } from "@/lib/store";
import { FormAlert, SubmitButton } from "./submit-button";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

function Field({
  name,
  label,
  defaultValue,
  required,
  type = "text",
  placeholder,
  className = "",
}: {
  name: string;
  label: string;
  defaultValue?: string | number | null;
  required?: boolean;
  type?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={name} className="label">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue ?? ""}
        min={type === "number" ? 0 : undefined}
        className="field"
      />
    </div>
  );
}

export function ListingForm({
  action,
  listing,
  admin = false,
}: {
  action: Action;
  listing?: Listing;
  admin?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const [photoError, setPhotoError] = useState<string>();
  const existing = listing?.photos ?? [];

  function onPhotosChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (existing.length + files.length > MAX_PHOTOS) setPhotoError(`You can add up to ${MAX_PHOTOS} photos in total.`);
    else if (files.some((f) => f.size > MAX_PHOTO_BYTES)) setPhotoError("Each photo must be 5 MB or smaller.");
    else setPhotoError(undefined);
  }

  return (
    <form action={formAction} className="flex flex-col gap-8">
      {listing && <input type="hidden" name="id" value={listing.id} />}
      <FormAlert error={state.error} />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">The property</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field name="title" label="Title" required defaultValue={listing?.title} className="md:col-span-2" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="category" className="label">
              Category<span className="text-destructive"> *</span>
            </label>
            <select id="category" name="category" required defaultValue={listing?.category ?? ""} className="field">
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <Field name="propertyType" label="Property type" placeholder="e.g. Apartment, Bedsitter, Office" defaultValue={listing?.propertyType} />
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="description" className="label">
              Description<span className="text-destructive"> *</span>
            </label>
            <textarea
              id="description"
              name="description"
              required
              minLength={20}
              rows={5}
              defaultValue={listing?.description}
              className="field leading-relaxed"
            />
          </div>
          <Field name="bedrooms" label="Bedrooms" type="number" defaultValue={listing?.bedrooms} />
          <Field name="bathrooms" label="Bathrooms" type="number" defaultValue={listing?.bathrooms} />
          <Field name="size" label="Size" placeholder="e.g. 95 sqm or 0.5 acre" defaultValue={listing?.size} />
          <Field
            name="amenities"
            label="Amenities"
            placeholder="Comma separated: Parking, Wi-Fi, Borehole"
            defaultValue={listing?.amenities.join(", ")}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">Location</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="county" className="label">
              County<span className="text-destructive"> *</span>
            </label>
            <select id="county" name="county" required defaultValue={listing?.county ?? ""} className="field">
              <option value="" disabled>
                Choose a county
              </option>
              {COUNTIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <Field name="town" label="Town" required defaultValue={listing?.town} />
          <Field name="area" label="Area / estate" defaultValue={listing?.area} />
          <Field name="address" label="Street address" defaultValue={listing?.address} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">Price and terms</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field name="price" label="Price (KES)" type="number" required defaultValue={listing?.price} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pricePeriod" className="label">
              Price per
            </label>
            <select id="pricePeriod" name="pricePeriod" defaultValue={listing?.pricePeriod ?? "month"} className="field">
              <option value="month">Month</option>
              <option value="night">Night</option>
            </select>
          </div>
          <Field name="deposit" label="Deposit" placeholder="e.g. 1 month" defaultValue={listing?.deposit} />
          <Field name="paymentMethod" label="Payment method" placeholder="e.g. M-Pesa" defaultValue={listing?.paymentMethod} />
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="conditions" className="label">
              Conditions
            </label>
            <textarea id="conditions" name="conditions" rows={3} defaultValue={listing?.conditions} className="field leading-relaxed" />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">Contact</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field name="contactPhone" label="Contact phone" type="tel" required placeholder="+254712345678" defaultValue={listing?.contactPhone} />
          <Field name="whatsapp" label="WhatsApp number" type="tel" placeholder="+254712345678" defaultValue={listing?.whatsapp} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">Photos</h2>
        {existing.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="label mb-2">Current photos (tick to remove)</legend>
            <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
              {existing.map((src, i) => (
                <label key={src} className="flex flex-col gap-1.5 text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Photo ${i + 1}`} className="aspect-square rounded-lg object-cover" />
                  <span className="flex items-center gap-1.5">
                    <input type="checkbox" name="removePhotos" value={src} className="accent-destructive" />
                    Remove
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="photos" className="label">
            Add photos
          </label>
          <input
            id="photos"
            name="photos"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={onPhotosChange}
            aria-describedby="photos-hint"
            className="field file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
          />
          <p id="photos-hint" className="text-xs text-muted-foreground">
            {`Up to ${MAX_PHOTOS} photos, JPG, PNG or WEBP, 5 MB each (4 MB total per upload on Vercel).`}
          </p>
          {photoError && (
            <p role="alert" className="text-sm text-destructive">
              {photoError}
            </p>
          )}
        </div>
      </section>

      {admin && listing && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">Moderation</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="status" className="label">
                Review status
              </label>
              <select id="status" name="status" defaultValue={listing.status} className="field">
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="availability" className="label">
                Availability
              </label>
              <select id="availability" name="availability" defaultValue={listing.availability} className="field">
                <option value="available">Available</option>
                <option value="rented">Rented</option>
              </select>
            </div>
          </div>
        </section>
      )}

      <div className="flex justify-end border-t border-border pt-6">
        <SubmitButton pendingText="Saving...">{listing ? "Save changes" : "Submit for review"}</SubmitButton>
      </div>
    </form>
  );
}
