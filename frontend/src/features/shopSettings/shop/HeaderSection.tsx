import { useState } from "react";
import { useSession } from "../../../core/services/servicesContext";
import { TextField } from "../../../shared/ui";
import { NAME_MAX } from "../../settings/RenameDialog";
import { SettingsSection, type SectionProps } from "./SettingsSection";
import { optionalText } from "./settingsInputs";

/**
 * En-tête du reçu (UC-SOC-06) : nom de la boutique (modifiable par le propriétaire depuis le
 * 15/12/2026 ; la session est relue pour l'afficher partout), ville, téléphone, adresse, NIU,
 * RCCM.
 */
export function HeaderSection(props: SectionProps) {
  const { header } = props.settings;
  const session = useSession();
  const [name, setName] = useState(header.name);
  const [city, setCity] = useState(header.city);
  const [phone, setPhone] = useState(header.phone);
  const [address, setAddress] = useState(header.address ?? "");
  const [niu, setNiu] = useState(header.niu ?? "");
  const [rccm, setRccm] = useState(header.rccm ?? "");
  const [errors, setErrors] = useState<{ name?: string; city?: string; phone?: string }>({});

  const collect = () => {
    const found = {
      ...(name.trim() === "" ? { name: "Le nom de la boutique est vide" } : {}),
      ...(city.trim() === "" ? { city: "La ville est vide" } : {}),
      ...(phone.trim() === "" ? { phone: "Le téléphone est vide" } : {}),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return null;
    return {
      name: name.trim(),
      city: city.trim(),
      phone: phone.trim(),
      address: optionalText(address),
      niu: optionalText(niu),
      rccm: optionalText(rccm),
    };
  };

  return (
    <SettingsSection
      {...props}
      title="En-tête du reçu"
      collect={collect}
      afterSave={async (saved) => {
        if (saved.header.name !== header.name) await session.loadMe();
      }}
    >
      <TextField
        label="Nom de la boutique"
        hint="Affiché en haut de l'application et sur les reçus."
        value={name}
        maxLength={NAME_MAX}
        error={errors.name}
        onChange={(event) => {
          setName(event.target.value);
          setErrors({});
        }}
      />
      <TextField
        label="Ville"
        value={city}
        maxLength={200}
        error={errors.city}
        onChange={(event) => {
          setCity(event.target.value);
          setErrors({});
        }}
      />
      <TextField
        label="Téléphone de la boutique"
        type="tel"
        inputMode="tel"
        value={phone}
        maxLength={32}
        error={errors.phone}
        onChange={(event) => {
          setPhone(event.target.value);
          setErrors({});
        }}
      />
      <TextField
        label="Adresse (facultatif)"
        value={address}
        maxLength={1000}
        onChange={(event) => {
          setAddress(event.target.value);
        }}
      />
      <TextField
        label="NIU (facultatif)"
        value={niu}
        maxLength={100}
        onChange={(event) => {
          setNiu(event.target.value);
        }}
      />
      <TextField
        label="RCCM (facultatif)"
        value={rccm}
        maxLength={100}
        onChange={(event) => {
          setRccm(event.target.value);
        }}
      />
    </SettingsSection>
  );
}
