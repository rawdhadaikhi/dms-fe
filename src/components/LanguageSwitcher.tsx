import {
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  IconButton,
  Text,
  HStack,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { SUPPORTED_LANGUAGES } from "../i18n";

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const current =
    SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language) ??
    SUPPORTED_LANGUAGES[0];

  return (
    <Menu placement="bottom-end">
      <MenuButton
        as={IconButton}
        aria-label="Language"
        variant="ghost"
        icon={<Text fontSize="xl">{current.flag}</Text>}
      />
      <MenuList>
        {SUPPORTED_LANGUAGES.map((lang) => (
          <MenuItem
            key={lang.code}
            onClick={() => i18n.changeLanguage(lang.code)}
            bg={lang.code === current.code ? "blackAlpha.50" : undefined}
            _dark={{ bg: lang.code === current.code ? "whiteAlpha.100" : undefined }}
          >
            <HStack>
              <Text fontSize="lg">{lang.flag}</Text>
              <Text>{lang.label}</Text>
            </HStack>
          </MenuItem>
        ))}
      </MenuList>
    </Menu>
  );
}
