import { useState } from "react";
import {
  Box,
  Button,
  Flex,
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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState("");
  const pwTooShort = password.length > 0 && password.length < 8;

  const pageBg = useColorModeValue("gray.50", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");
  const headingColor = useColorModeValue("gray.900", "white");
  const subtitleColor = useColorModeValue("gray.500", "gray.400");
  const labelColor = useColorModeValue("gray.600", "gray.300");
  const inputBg = useColorModeValue("gray.50", "gray.700");
  const inputBorder = useColorModeValue("gray.200", "gray.600");
  const inputHoverBorder = useColorModeValue("gray.300", "gray.500");
  const inputFocusBg = useColorModeValue("white", "gray.800");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwTooShort) return;
    setLoading(true);
    try {
      await register(email, password, username);
      await login(email, password);
      toast({ status: "success", title: t("common.success") });
      nav("/");
    } catch (err) {
      toast({
        status: "error",
        title: extractErrorMessage(err, t("errors.registerFailed")),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Flex align="center" justify="center" bg={pageBg} px={4}>
      <Box
        bg={cardBg}
        p={8}
        borderRadius="xl"
        boxShadow="lg"
        w="100%"
        maxW="480px"
      >
        <Stack spacing={6}>

          {/* Header */}
          <Box textAlign="center">
            <Heading
              size="lg"
              color={headingColor}
              fontWeight="700"
              letterSpacing="-0.02em"
            >
              {t("auth.registerTitle")}
            </Heading>
            <Text color={subtitleColor} mt={2} fontSize="sm">
              {t("auth.registerSubtitle")}
            </Text>
          </Box>

          {/* Form */}
          <form onSubmit={onSubmit}>
            <Stack spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600" color={labelColor} mb={1}>
                  {t("auth.username")}
                </FormLabel>
                <Input
                  type="text"
                  placeholder={t("auth.usernamePlaceholder")}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  bg={inputBg}
                  border="1.5px solid"
                  borderColor={inputBorder}
                  borderRadius="lg"
                  h="44px"
                  fontSize="sm"
                  transition="all 0.2s"
                  _hover={{ borderColor: inputHoverBorder }}
                  _focus={{
                    borderColor: "#6366F1",
                    boxShadow: "0 0 0 3px rgba(99,102,241,0.15)",
                    bg: inputFocusBg,
                    outline: "none",
                  }}
                  _placeholder={{ color: "gray.400", fontSize: "sm" }}
                />
              </FormControl>

              {/* Email */}
              <FormControl isRequired>
                <FormLabel
                  fontSize="sm"
                  fontWeight="600"
                  color={labelColor}
                  mb={1}
                >
                  {t("auth.email")}
                </FormLabel>
                <Input
                  type="email"
                  placeholder={t("auth.emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  bg={inputBg}
                  border="1.5px solid"
                  borderColor={inputBorder}
                  borderRadius="lg"
                  h="44px"
                  fontSize="sm"
                  transition="all 0.2s"
                  _hover={{ borderColor: inputHoverBorder }}
                  _focus={{
                    borderColor: "#6366F1",
                    boxShadow: "0 0 0 3px rgba(99,102,241,0.15)",
                    bg: inputFocusBg,
                    outline: "none",
                  }}
                  _placeholder={{ color: "gray.400", fontSize: "sm" }}
                />
              </FormControl>

              {/* Password */}
              <FormControl isRequired isInvalid={pwTooShort}>
                <FormLabel
                  fontSize="sm"
                  fontWeight="600"
                  color={labelColor}
                  mb={1}
                >
                  {t("auth.password")}
                </FormLabel>
                <InputGroup>
                  <Input
                    type={showPw ? "text" : "password"}
                    placeholder={t("auth.passwordPlaceholder")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    bg={inputBg}
                    border="1.5px solid"
                    borderColor={inputBorder}
                    borderRadius="lg"
                    h="44px"
                    fontSize="sm"
                    transition="all 0.2s"
                    _hover={{ borderColor: inputHoverBorder }}
                    _focus={{
                      borderColor: "#6366F1",
                      boxShadow: "0 0 0 3px rgba(99,102,241,0.15)",
                      bg: inputFocusBg,
                      outline: "none",
                    }}
                    _placeholder={{ color: "gray.400", fontSize: "sm" }}
                  />
                  <InputRightElement h="44px">
                    <IconButton
                      aria-label="toggle password"
                      variant="ghost"
                      size="sm"
                      color="gray.400"
                      icon={showPw ? <ViewOffIcon /> : <ViewIcon />}
                      onClick={() => setShowPw((v) => !v)}
                      _hover={{ color: "#6366F1", bg: "transparent" }}
                    />
                  </InputRightElement>
                </InputGroup>
                <FormErrorMessage fontSize="xs">
                  {t("errors.passwordTooShort")}
                </FormErrorMessage>
              </FormControl>

              {/* Submit */}
              <Button
                type="submit"
                size="lg"
                w="100%"
                h="44px"
                mt={1}
                bg="#6366F1"
                color="white"
                fontWeight="600"
                fontSize="sm"
                borderRadius="lg"
                isLoading={loading}
                isDisabled={pwTooShort}
                _hover={{
                  bg: "#4F46E5",
                  transform: "translateY(-1px)",
                  boxShadow: "0 4px 14px rgba(99,102,241,0.4)",
                }}
                _active={{ bg: "#4338CA", transform: "translateY(0)" }}
                _disabled={{
                  opacity: 0.5,
                  cursor: "not-allowed",
                  transform: "none",
                  boxShadow: "none",
                }}
                transition="all 0.15s ease"
              >
                {t("auth.signupCta")}
              </Button>

            </Stack>
          </form>

          {/* Sign-in link */}
          <Text textAlign="center" fontSize="sm" color={subtitleColor}>
            {t("auth.haveAccount")}{" "}
            <CLink
              as={RouterLink}
              to="/login"
              color="#6366F1"
              fontWeight="semibold"
              _hover={{ color: "#4F46E5", textDecoration: "underline" }}
            >
              {t("auth.signinCta")}
            </CLink>
          </Text>

        </Stack>
      </Box>
    </Flex>
  );
}