// Maps PropStream CSV headers → our leads schema field names
export const propstreamMap: Record<string, string> = {
  address: 'Property Address',
  city: 'City',
  state: 'State',
  zip: 'Zip',
  county: 'County',
  property_type: 'Property Type',
  beds: 'Bedrooms',
  baths: 'Bathrooms',
  sqft: 'Building Size',
  year_built: 'Year Built',
  lot_size: 'Lot Size',
  owner_name: 'Owner 1 Full Name',
  owner_phone: 'Owner 1 Phone',
  owner_email: 'Owner 1 Email',
}
