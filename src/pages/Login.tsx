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
} from "@chakra-ui/react";
import { ViewIcon, ViewOffIcon } from "@chakra-ui/icons";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api.services.ts";

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const nav = useNavigate();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const pageBg = useColorModeValue("gray.50", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");
  const headingColor = useColorModeValue("gray.900", "white");
  const subtitleColor = useColorModeValue("gray.500", "gray.400");
  const labelColor = useColorModeValue("gray.600", "gray.300");
  const inputBg = useColorModeValue("gray.50", "gray.700");
  const inputBorder = useColorModeValue("gray.200", "gray.600");
  const inputHoverBorder = useColorModeValue("gray.300", "gray.500");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast({ status: "success", title: t("common.success") });
      nav("/");
    } catch (err) {
      toast({
        status: "error",
        title: extractErrorMessage(err, t("errors.loginFailed")),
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
              {t("auth.loginTitle")}
            </Heading>
            <Text color={subtitleColor} mt={2} fontSize="sm">
              {t("auth.loginSubtitle")}
            </Text>
          </Box>

          {/* Form */}
          <form onSubmit={onSubmit}>
            <Stack spacing={4}>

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
                    bg: useColorModeValue("white", "gray.800"),
                    outline: "none",
                  }}
                  _placeholder={{ color: "gray.400", fontSize: "sm" }}
                />
              </FormControl>

              {/* Password */}
              <FormControl isRequired>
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
                    placeholder={t("auth.passwordPlaceholderlogin")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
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
                      bg: useColorModeValue("white", "gray.800"),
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
                _hover={{
                  bg: "#4F46E5",
                  transform: "translateY(-1px)",
                  boxShadow: "0 4px 14px rgba(99,102,241,0.4)",
                }}
                _active={{ bg: "#4338CA", transform: "translateY(0)" }}
                transition="all 0.15s ease"
              >
                {t("auth.signinCta")}
              </Button>
            </Stack>
          </form>

          {/* Sign-up link */}
          <Text textAlign="center" fontSize="sm" color={subtitleColor}>
            {t("auth.noAccount")}{" "}
            <CLink
              as={RouterLink}
              to="/register"
              color="#6366F1"
              fontWeight="semibold"
              _hover={{ color: "#4F46E5", textDecoration: "underline" }}
            >
              {t("auth.signupCta")}
            </CLink>
          </Text>

        </Stack>
      </Box>
    </Flex>
  );
}