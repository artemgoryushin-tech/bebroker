type PhoneCountry = {
	iso: string;
	flag: string;
	name: string;
	dial: string;
};

const countries: PhoneCountry[] = [
	{ iso: "GB", flag: "🇬🇧", name: "United Kingdom", dial: "+44" },
	{ iso: "US", flag: "🇺🇸", name: "United States", dial: "+1" },
	{ iso: "DE", flag: "🇩🇪", name: "Germany", dial: "+49" },
	{ iso: "ES", flag: "🇪🇸", name: "Spain", dial: "+34" },
	{ iso: "FR", flag: "🇫🇷", name: "France", dial: "+33" },
	{ iso: "BR", flag: "🇧🇷", name: "Brazil", dial: "+55" },
	{ iso: "PT", flag: "🇵🇹", name: "Portugal", dial: "+351" },
	{ iso: "TH", flag: "🇹🇭", name: "Thailand", dial: "+66" },
	{ iso: "ID", flag: "🇮🇩", name: "Indonesia", dial: "+62" },
	{ iso: "MY", flag: "🇲🇾", name: "Malaysia", dial: "+60" },
	{ iso: "PH", flag: "🇵🇭", name: "Philippines", dial: "+63" },
	{ iso: "AE", flag: "🇦🇪", name: "United Arab Emirates", dial: "+971" },
	{ iso: "CA", flag: "🇨🇦", name: "Canada", dial: "+1" },
	{ iso: "AU", flag: "🇦🇺", name: "Australia", dial: "+61" },
	{ iso: "MX", flag: "🇲🇽", name: "Mexico", dial: "+52" },
	{ iso: "AR", flag: "🇦🇷", name: "Argentina", dial: "+54" },
	{ iso: "CL", flag: "🇨🇱", name: "Chile", dial: "+56" },
	{ iso: "CO", flag: "🇨🇴", name: "Colombia", dial: "+57" },
	{ iso: "IN", flag: "🇮🇳", name: "India", dial: "+91" },
	{ iso: "NG", flag: "🇳🇬", name: "Nigeria", dial: "+234" },
	{ iso: "ZA", flag: "🇿🇦", name: "South Africa", dial: "+27" },
	{ iso: "TR", flag: "🇹🇷", name: "Turkey", dial: "+90" },
	{ iso: "RU", flag: "🇷🇺", name: "Russia", dial: "+7" },
	{ iso: "KZ", flag: "🇰🇿", name: "Kazakhstan", dial: "+7" },
];

const pathLanguageMap: Record<string, string> = {
	br: "BR",
	pt: "BR",
	es: "ES",
	th: "TH",
	id: "ID",
	ms: "MY",
	tl: "PH",
	en: "US",
};

const normalizeIso = (value: string | undefined): string => {
	const iso = String(value || "").toUpperCase();
	return iso === "UK" ? "GB" : iso;
};

const countryByIso = (iso: string | undefined): PhoneCountry | undefined =>
	countries.find((country) => country.iso === normalizeIso(iso));

const countryByDial = (dial: string): PhoneCountry | undefined =>
	countries.find((country) => country.dial === dial);

const getInitialCountry = (): PhoneCountry => {
	const browserLocale = (navigator.languages && navigator.languages[0]) || navigator.language || "";
	const browserRegion = browserLocale.split("-")[1];
	const pathLangMatch = window.location.pathname.match(/^\/([a-z]{2})(\/|$)/i);
	const pathLang = pathLangMatch ? pathLangMatch[1].toLowerCase() : "";

	return (
		countryByIso(browserRegion) ||
		countryByIso(pathLanguageMap[pathLang]) ||
		countryByDial("+1") ||
		countries[0]
	);
};

const syncPhoneValue = (picker: HTMLElement): void => {
	const input = picker.querySelector<HTMLInputElement>("[data-phone-input]");
	const fullInput = picker.querySelector<HTMLInputElement>("[data-phone-full]");
	const countryInput = picker.querySelector<HTMLInputElement>("[data-phone-country]");
	const selected = countryByIso(picker.dataset.phoneIso) || getInitialCountry();
	const localValue = input ? input.value.trim() : "";

	if (fullInput) {
		fullInput.value = localValue.startsWith("+") ? localValue : `${selected.dial}${localValue ? ` ${localValue}` : ""}`;
	}

	if (countryInput) {
		countryInput.value = selected.iso;
	}
};

const closePicker = (picker: HTMLElement): void => {
	const phoneCode = picker.querySelector<HTMLElement>("[data-phone-code]");
	const toggle = picker.querySelector<HTMLButtonElement>("[data-phone-toggle]");
	phoneCode?.classList.remove("is-open");
	toggle?.setAttribute("aria-expanded", "false");
};

export function setupPhonePickers(): void {
	const pickers = document.querySelectorAll<HTMLElement>("[data-phone-picker]");
	if (!pickers.length) return;

	const closeOtherPickers = (currentPicker: HTMLElement): void => {
		pickers.forEach((picker) => {
			if (picker !== currentPicker) closePicker(picker);
		});
	};

	const setCountry = (picker: HTMLElement, country: PhoneCountry): void => {
		const flag = picker.querySelector<HTMLElement>("[data-phone-flag]");
		const dial = picker.querySelector<HTMLElement>("[data-phone-dial]");
		const options = picker.querySelectorAll<HTMLElement>("[data-phone-option]");

		picker.dataset.phoneIso = country.iso;
		if (flag) flag.textContent = country.flag;
		if (dial) dial.textContent = country.dial;

		options.forEach((option) => {
			const isSelected = option.dataset.iso === country.iso;
			option.classList.toggle("is-selected", isSelected);
			option.setAttribute("aria-selected", String(isSelected));
		});

		syncPhoneValue(picker);
	};

	pickers.forEach((picker) => {
		const menu = picker.querySelector<HTMLElement>("[data-phone-menu]");
		const toggle = picker.querySelector<HTMLButtonElement>("[data-phone-toggle]");
		const input = picker.querySelector<HTMLInputElement>("[data-phone-input]");
		if (!menu || !toggle || !input) return;

		if (!menu.hasChildNodes()) {
			countries.forEach((country) => {
				const option = document.createElement("button");
				option.type = "button";
				option.className = "phone-code__option";
				option.dataset.phoneOption = "";
				option.dataset.iso = country.iso;
				option.setAttribute("role", "option");
				option.innerHTML = `
					<span class="phone-code__flag" aria-hidden="true">${country.flag}</span>
					<span class="phone-code__option-name">${country.name}</span>
					<span class="phone-code__option-dial">${country.dial}</span>
				`;
				option.addEventListener("click", () => {
					setCountry(picker, country);
					closePicker(picker);
					input.focus();
				});
				menu.appendChild(option);
			});
		}

		setCountry(picker, getInitialCountry());

		toggle.addEventListener("click", () => {
			const phoneCode = picker.querySelector<HTMLElement>("[data-phone-code]");
			const isOpen = Boolean(phoneCode?.classList.contains("is-open"));
			closeOtherPickers(picker);
			phoneCode?.classList.toggle("is-open", !isOpen);
			toggle.setAttribute("aria-expanded", String(!isOpen));
		});

		input.addEventListener("input", () => syncPhoneValue(picker));

		const form = picker.closest("form");
		form?.addEventListener("reset", () => {
			window.setTimeout(() => syncPhoneValue(picker), 0);
		});
	});

	document.addEventListener("click", (event) => {
		pickers.forEach((picker) => {
			if (!picker.contains(event.target as Node)) closePicker(picker);
		});
	});

	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") return;
		pickers.forEach(closePicker);
	});
}
