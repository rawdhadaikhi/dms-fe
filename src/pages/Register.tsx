import { useState } from "react";
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Heading,
  Input,
  InputGroup,
  InputRightElement,
  IconButton,
  Stack,
  Text,
  useColorModeValue,
  useToast,
  Link as CLink,
  FormErrorMessage,
} from "@chakra-ui/react";
import { ViewIcon, ViewOffIcon } from "@chakra-ui/icons";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api.services.ts";

export default function RegisterPage() {
  const { t } = useTranslation();
  const { register, login } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const cardBg = useColorModeValue("white", "gray.800");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const pwTooShort = password.length > 0 && password.length < 8;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwTooShort) return;
    setLoading(true);
    try {
      await register(email, password);
      await login(email, password);
      toast({ status: "success", title: t("common.success") });
      nav("/");
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.registerFailed")) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box bg={cardBg} p={8} borderRadius="xl" boxShadow="lg">
      <Stack spacing={6}>
        <Box textAlign="center">
          <Heading size="lg">{t("auth.registerTitle")}</Heading>
          <Text color="gray.500" mt={2}>
            {t("auth.registerSubtitle")}
          </Text>
        </Box>

        <form onSubmit={onSubmit}>
          <Stack spacing={4}>
            <FormControl isRequired>
              <FormLabel>{t("auth.email")}</FormLabel>
              <Input
                type="email"
                placeholder={t("auth.emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </FormControl>
            <FormControl isRequired isInvalid={pwTooShort}>
              <FormLabel>{t("auth.password")}</FormLabel>
              <InputGroup>
                <Input
                  type={showPw ? "text" : "password"}
                  placeholder={t("auth.passwordPlaceholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <InputRightElement>
                  <IconButton
                    aria-label="toggle password"
                    variant="ghost"
                    size="sm"
                    icon={showPw ? <ViewOffIcon /> : <ViewIcon />}
                    onClick={() => setShowPw((v) => !v)}
                  />
                </InputRightElement>
              </InputGroup>
              <FormErrorMessage>{t("errors.passwordTooShort")}</FormErrorMessage>
            </FormControl>
            <Button type="submit" size="lg" isLoading={loading} isDisabled={pwTooShort}>
              {t("auth.signupCta")}
            </Button>
          </Stack>
        </form>

        <Text textAlign="center" fontSize="sm">
          {t("auth.haveAccount")}{" "}
          <CLink as={RouterLink} to="/login" color="brand.500" fontWeight="semibold">
            {t("auth.signinCta")}
          </CLink>
        </Text>
      </Stack>
    </Box>
  );
}
