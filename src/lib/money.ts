const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
/** Rupees in the Indian number format, for example ₹1,50,000. */
export const formatRupees = (amount: number) => rupees.format(amount);
