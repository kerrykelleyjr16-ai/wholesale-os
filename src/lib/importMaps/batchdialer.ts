// Maps BatchDialer CSV headers → our leads schema field names
export const batchdialerMap: Record<string, string> = {
  address: 'Property Address',
  city: 'Property City',
  state: 'Property State',
  zip: 'Property Zip',
  county: 'Property County',
  property_type: 'Property Type',
  beds: 'Beds',
  baths: 'Baths',
  sqft: 'SqFt',
  year_built: 'Year Built',
  owner_name: 'Contact Name',
  owner_phone: 'Phone',
  owner_email: 'Email',
}
