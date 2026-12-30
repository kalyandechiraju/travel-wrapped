// GeoNames admin1CodesASCII with postal abbreviations. See CREDITS.md.
export const subdivisions = `AU-01 ACT Australian Capital Territory
AU-02 NSW New South Wales
AU-03 NT Northern Territory
AU-04 QLD Queensland
AU-05 SA South Australia
AU-06 TAS Tasmania
AU-07 VIC Victoria
AU-08 WA Western Australia
CA-01 AB Alberta
CA-02 BC British Columbia
CA-03 MB Manitoba
CA-04 NB New Brunswick
CA-05 NL Newfoundland and Labrador
CA-07 NS Nova Scotia
CA-08 ON Ontario
CA-09 PE Prince Edward Island
CA-10 QC Quebec
CA-11 SK Saskatchewan
CA-12 YT Yukon
CA-13 NT Northwest Territories
CA-14 NU Nunavut
IN-01 - Andaman and Nicobar
IN-02 - Andhra Pradesh
IN-03 - Assam
IN-05 - Chandigarh
IN-07 - Delhi
IN-09 - Gujarat
IN-10 - Haryana
IN-11 - Himachal Pradesh
IN-12 - Jammu and Kashmir
IN-13 - Kerala
IN-14 - Lakshadweep
IN-16 - Maharashtra
IN-17 - Manipur
IN-18 - Meghalaya
IN-19 - Karnataka
IN-20 - Nagaland
IN-21 - Odisha
IN-22 - Puducherry
IN-23 - Punjab
IN-24 - Rajasthan
IN-25 - Tamil Nadu
IN-26 - Tripura
IN-28 - West Bengal
IN-29 - Sikkim
IN-30 - Arunachal Pradesh
IN-31 - Mizoram
IN-33 - Goa
IN-34 - Bihar
IN-35 - Madhya Pradesh
IN-36 - Uttar Pradesh
IN-37 - Chhattisgarh
IN-38 - Jharkhand
IN-39 - Uttarakhand
IN-40 - Telangana
IN-41 - Ladakh
IN-52 - Dadra and Nagar Haveli and Daman and Diu
US-AK AK Alaska
US-AL AL Alabama
US-AR AR Arkansas
US-AZ AZ Arizona
US-CA CA California
US-CO CO Colorado
US-CT CT Connecticut
US-DC DC District of Columbia
US-DE DE Delaware
US-FL FL Florida
US-GA GA Georgia
US-HI HI Hawaii
US-IA IA Iowa
US-ID ID Idaho
US-IL IL Illinois
US-IN IN Indiana
US-KS KS Kansas
US-KY KY Kentucky
US-LA LA Louisiana
US-MA MA Massachusetts
US-MD MD Maryland
US-ME ME Maine
US-MI MI Michigan
US-MN MN Minnesota
US-MO MO Missouri
US-MS MS Mississippi
US-MT MT Montana
US-NC NC North Carolina
US-ND ND North Dakota
US-NE NE Nebraska
US-NH NH New Hampshire
US-NJ NJ New Jersey
US-NM NM New Mexico
US-NV NV Nevada
US-NY NY New York
US-OH OH Ohio
US-OK OK Oklahoma
US-OR OR Oregon
US-PA PA Pennsylvania
US-RI RI Rhode Island
US-SC SC South Carolina
US-SD SD South Dakota
US-TN TN Tennessee
US-TX TX Texas
US-UT UT Utah
US-VA VA Virginia
US-VT VT Vermont
US-WA WA Washington
US-WI WI Wisconsin
US-WV WV West Virginia
US-WY WY Wyoming`
  .split('\n')
  .map((row) => {
    const [key, code, ...name] = row.split(' ')
    return { key, code, name: name.join(' ') }
  })
