/* PLANKARTA country metadata. Product rates are intentionally not hard-coded here. */
(function (global) {
  "use strict";
  const countries = {
    US:{name:"United States",flag:"🇺🇸",currency:"USD",symbol:"$",locale:"en-US",market:"United States"},
    AE:{name:"United Arab Emirates",flag:"🇦🇪",currency:"AED",symbol:"د.إ",locale:"en-AE",market:"United Arab Emirates"},
    GB:{name:"United Kingdom",flag:"🇬🇧",currency:"GBP",symbol:"£",locale:"en-GB",market:"United Kingdom"},
    CA:{name:"Canada",flag:"🇨🇦",currency:"CAD",symbol:"$",locale:"en-CA",market:"Canada"},
    AU:{name:"Australia",flag:"🇦🇺",currency:"AUD",symbol:"$",locale:"en-AU",market:"Australia"},
    SG:{name:"Singapore",flag:"🇸🇬",currency:"SGD",symbol:"$",locale:"en-SG",market:"Singapore"},
    IN:{name:"India",flag:"🇮🇳",currency:"INR",symbol:"₹",locale:"en-IN",market:"India"}
  };
  function getSelected() { return sessionStorage.getItem("plankarta_country") || ""; }
  function setSelected(code) { if (!countries[code]) throw new Error("Unsupported country"); sessionStorage.setItem("plankarta_country",code); }
  function formatMoney(amount, code) {
    const country = countries[code || getSelected()];
    if (!country || !Number.isFinite(Number(amount))) return String(amount);
    return new Intl.NumberFormat(country.locale,{style:"currency",currency:country.currency,maximumFractionDigits:0}).format(Number(amount));
  }
  global.PlankartaCountries = Object.freeze({all:countries,getSelected,setSelected,formatMoney,get:(code)=>countries[code]||null});
})(window);