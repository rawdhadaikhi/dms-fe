import {
  Box,
  Heading,
  HStack,
  Stack,
  Text,
  useColorMode,
  useColorModeValue,
  SimpleGrid,
  Button,
  Divider,
  Select,
  FormControl,
  FormLabel,
  Input,
} from "@chakra-ui/react";
import { SunIcon, MoonIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import { SUPPORTED_LANGUAGES } from "../i18n";
import { useAuth } from "../context/AuthContext";

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { colorMode, setColorMode } = useColorMode();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const { email } = useAuth();

  const apiUrl = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="lg">{t("settings.title")}</Heading>
        <Text color="gray.500">{t("settings.preferences")}</Text>
      </Box>

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
        <Box bg={cardBg} p={6} borderRadius="xl" borderWidth="1px" borderColor={border}>
          <Heading size="sm" mb={4}>
            {t("settings.appearance")}
          </Heading>
          <Stack spacing={4}>
            <Box>
              <Text fontSize="sm" color="gray.500" mb={2}>
                {t("common.theme")}
              </Text>
              <HStack>
                <Button
                  leftIcon={<SunIcon />}
                  variant={colorMode === "light" ? "solid" : "outline"}
                  onClick={() => setColorMode("light")}
                >
                  {t("common.light")}
                </Button>
                <Button
                  leftIcon={<MoonIcon />}
                  variant={colorMode === "dark" ? "solid" : "outline"}
                  onClick={() => setColorMode("dark")}
                >
                  {t("common.dark")}
                </Button>
              </HStack>
            </Box>
          </Stack>
        </Box>

        <Box bg={cardBg} p={6} borderRadius="xl" borderWidth="1px" borderColor={border}>
          <Heading size="sm" mb={4}>
            {t("settings.localization")}
          </Heading>
          <FormControl>
            <FormLabel>{t("common.language")}</FormLabel>
            <Select value={i18n.language} onChange={(e) => i18n.changeLanguage(e.target.value)}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.label}
                </option>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Box bg={cardBg} p={6} borderRadius="xl" borderWidth="1px" borderColor={border}>
          <Heading size="sm" mb={4}>
            {t("settings.account")}
          </Heading>
          <Stack spacing={3}>
            <Box>
              <Text fontSize="xs" color="gray.500">
                {t("auth.email")}
              </Text>
              <Text>{email ?? "—"}</Text>
            </Box>
          </Stack>
        </Box>

        <Box bg={cardBg} p={6} borderRadius="xl" borderWidth="1px" borderColor={border}>
          <Heading size="sm" mb={4}>
            {t("settings.apiEndpoint")}
          </Heading>
          <FormControl>
            <Input value={apiUrl} isReadOnly fontFamily="mono" fontSize="sm" />
            <Text fontSize="xs" color="gray.500" mt={2}>
              Set <code>VITE_API_BASE_URL</code> in <code>.env</code> to change.
            </Text>
          </FormControl>
        </Box>
      </SimpleGrid>

      <Divider />
    </Stack>
  );
}
