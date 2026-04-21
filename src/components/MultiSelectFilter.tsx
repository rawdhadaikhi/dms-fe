import { Select, type OptionBase, type ChakraStylesConfig } from "chakra-react-select";
import { Box, FormLabel, useColorModeValue } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";

export interface FilterOption extends OptionBase {
  label: string;
  value: string;
  colorScheme?: string;
}

interface Props {
  label?: string;
  options: FilterOption[];
  value: FilterOption[];
  onChange: (vals: FilterOption[]) => void;
  placeholder?: string;
  isMulti?: boolean;
  size?: "sm" | "md" | "lg";
}

export function MultiSelectFilter({
  label,
  options,
  value,
  onChange,
  placeholder,
  isMulti = true,
  size = "sm",
}: Props) {
  const { t } = useTranslation();
  const menuBg = useColorModeValue("white", "gray.800");

  const chakraStyles: ChakraStylesConfig<FilterOption, true> = {
    menu: (provided) => ({
      ...provided,
      bg: menuBg,
      zIndex: 20,
    }),
    multiValue: (provided) => ({
      ...provided,
      borderRadius: "full",
    }),
    control: (provided) => ({
      ...provided,
      minW: "180px",
    }),
  };

  return (
    <Box minW="180px" flex={{ base: "1 1 100%", md: "0 0 auto" }}>
      {label && (
        <FormLabel fontSize="xs" mb={1} color="gray.500" fontWeight="medium">
          {label}
        </FormLabel>
      )}
      <Select<FilterOption, true>
        isMulti={isMulti as true}
        options={options}
        value={value}
        onChange={(vals) => onChange(vals as FilterOption[])}
        placeholder={placeholder ?? t("filters.selectPlaceholder")}
        noOptionsMessage={() => t("filters.noOptions")}
        closeMenuOnSelect={!isMulti}
        size={size}
        chakraStyles={chakraStyles}
        selectedOptionStyle="check"
        hideSelectedOptions={false}
      />
    </Box>
  );
}
