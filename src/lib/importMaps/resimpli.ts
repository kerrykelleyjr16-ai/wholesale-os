// Maps REsimpli CSV headers → our leads schema field names
// Note: REsimpli splits owner name into First Name / Last Name.
// We map Owner First Name as best-effort — owner_name will be first name only.
export const resimpliMap: Record<string, string> = {
  address: 'Property Street',
  city: 'Property City',
  state: 'Property State',
  zip: 'Property Zip Code',
  county: 'County',
  property_type: 'Property Type',
  beds: 'Beds',
  baths: 'Baths',
  sqft: 'Property Square Feet',
  year_built: 'Year Built',
  lot_size: 'Lot Size',
  owner_name: 'Owner First Name',
  owner_phone: 'Owner Phone',
  owner_email: 'Owner Email',
}
