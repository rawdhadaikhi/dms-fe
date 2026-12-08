import { useEffect, useState } from "react";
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
  Progress,
  Skeleton,
} from "@chakra-ui/react";
import { SunIcon, MoonIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import { SUPPORTED_LANGUAGES } from "../i18n";
import { useAuth } from "../context/AuthContext";
import { usersService } from "../services/users.services";

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { colorMode, setColorMode } = useColorMode();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const { email } = useAuth();

  const [used, setUsed] = useState(0);
  const [quota, setQuota] = useState(0);
  const [loadingQuota, setLoadingQuota] = useState(true);

  useEffect(() => {
    let cancelled = false;
    usersService.getMe()
      .then((me) => {
        if (cancelled) return;
        setUsed(me.storage_used_bytes);
        setQuota(me.storage_quota_bytes);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingQuota(false);
      });
    return () => { cancelled = true; };
  }, []);

  const usedPct = quota > 0 ? Math.min(100, (used / quota) * 100) : 0;
  const quotaColor = usedPct >= 90 ? "red" : usedPct >= 70 ? "orange" : "green";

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
            {t("settings.storage", "Storage")}
          </Heading>
          {loadingQuota ? (
            <Stack spacing={3}>
              <Skeleton h="20px" />
              <Skeleton h="14px" w="60%" />
            </Stack>
          ) : (
            <Stack spacing={3}>
              <Progress
                value={usedPct}
                size="sm"
                borderRadius="full"
                colorScheme={quotaColor}
              />
              <Text fontSize="sm" color="gray.500">
                {formatBytes(used)} {t("settings.storageOf", "of")} {formatBytes(quota)}{" "}
                {t("settings.storageUsed", "used")}
              </Text>
            </Stack>
          )}
        </Box>
      </SimpleGrid>

      <Divider />
    </Stack>
  );
}