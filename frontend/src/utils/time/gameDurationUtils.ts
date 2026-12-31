import { wordToProperCase } from "../string/wordToProperCase";

export const durationOptions: { label: string; value: string }[] = [
        { label: "Quick", value: "15 min" },
        { label: "Standard", value: "30 min" },
        { label: "Marathon", value: "60 min" },
    ];

export const getDurationValue = (label: string) => {
    if (label === "UNLIMITED") {
        return "Unlimited";
    }
    label = wordToProperCase(label);
    const value = durationOptions.find(el => el.label === label)?.value;
    return value ? `${value}` : '';
}