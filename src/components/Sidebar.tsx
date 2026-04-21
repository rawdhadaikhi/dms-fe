import {
  Box,
  VStack,
  HStack,
  Text,
  Icon,
  Flex,
  Image,
  useColorModeValue,
} from "@chakra-ui/react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FiGrid,
  FiFileText,
  FiUsers,
  FiList,
  FiSettings,
} from "react-icons/fi";
import type { IconType } from "react-icons";

interface NavItem {
  to: string;
  labelKey: string;
  icon: IconType;
}

const items: NavItem[] = [
  { to: "/", labelKey: "nav.dashboard", icon: FiGrid },
  { to: "/documents", labelKey: "nav.documents", icon: FiFileText },
  { to: "/users", labelKey: "nav.users", icon: FiUsers },
  { to: "/logs", labelKey: "nav.logs", icon: FiList },
  { to: "/settings", labelKey: "nav.settings", icon: FiSettings },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const location = useLocation();
  const bg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const activeBg = useColorModeValue("brand.50", "whiteAlpha.100");
  const activeColor = useColorModeValue("brand.600", "brand.200");
  const hoverBg = useColorModeValue("gray.100", "whiteAlpha.50");

  return (
    <Box
      as="aside"
      w={{ base: "full", md: "260px" }}
      h="full"
      bg={bg}
      borderInlineEndWidth={{ base: 0, md: "1px" }}
      borderColor={border}
      py={6}
      px={4}
    >
      <Flex align="center" gap={3} px={2} mb={8}>
        <Image
          src="/idms-icon.svg"
          alt="IDMS"
          boxSize="40px"
          draggable={false}
        />
        <Box>
          <Text
            fontSize="lg"
            fontWeight="extrabold"
            lineHeight="1"
            letterSpacing="-0.5px"
            color={useColorModeValue("#004097", "brand.200")}
          >
            idms
          </Text>
          <Text fontSize="xs" color="gray.500" lineHeight="1.3" mt={1} noOfLines={2}>
            {t("common.appFullName")}
          </Text>
        </Box>
      </Flex>

      <VStack as="nav" align="stretch" spacing={1}>
        {items.map((item) => {
          const active =
            item.to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.to);
          return (
            <HStack
              key={item.to}
              as={NavLink}
              to={item.to}
              onClick={onNavigate}
              px={3}
              py={2.5}
              borderRadius="md"
              bg={active ? activeBg : "transparent"}
              color={active ? activeColor : "inherit"}
              fontWeight={active ? "semibold" : "medium"}
              _hover={{ bg: active ? activeBg : hoverBg, textDecoration: "none" }}
              spacing={3}
            >
              <Icon as={item.icon} boxSize={5} />
              <Text>{t(item.labelKey)}</Text>
            </HStack>
          );
        })}
      </VStack>
    </Box>
  );
}
