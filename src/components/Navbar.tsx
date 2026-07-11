// src/components/Navbar.tsx
import {
  Flex, HStack, IconButton, Menu, MenuButton,
  MenuList, MenuItem, Avatar, Text,
  useColorModeValue, Box,
} from "@chakra-ui/react";
import { HamburgerIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher }    from "./LanguageSwitcher";
import { ColorModeToggle }     from "./ColorModeToggle";
import { NotificationBell }    from "./NotificationBell";       // ← NEW
import { useAuth }             from "../context/AuthContext";
import { useNavigate }         from "react-router-dom";

export function Navbar({ onOpenSidebar }: { onOpenSidebar: () => void }) {
  const { t }  = useTranslation();
  const { email, logout } = useAuth();
  const nav    = useNavigate();
  const bg     = useColorModeValue("white",    "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");

  return (
    <Flex
      as="header"
      align="center"
      justify="space-between"
      h="64px"
      px={{ base: 4, md: 6 }}
      bg={bg}
      borderBottomWidth="1px"
      borderColor={border}
      position="sticky"
      top={0}
      zIndex={5}
    >
      {/* Left: hamburger (mobile only) */}
      <HStack>
        <IconButton
          aria-label="Open menu"
          variant="ghost"
          icon={<HamburgerIcon />}
          display={{ base: "inline-flex", md: "none" }}
          onClick={onOpenSidebar}
        />
      </HStack>

      {/* Right: lang switcher + color mode + bell + avatar */}
      <HStack spacing={2}>
        <LanguageSwitcher />
        <ColorModeToggle />
        <NotificationBell />                                    {/* ← NEW */}
        <Menu placement="bottom-end">
          <MenuButton
            as={Box}
            role="button"
            cursor="pointer"
            px={2}
            py={1}
            borderRadius="md"
            _hover={{ bg: useColorModeValue("gray.100", "whiteAlpha.100") }}
          >
            <HStack>
              <Avatar size="sm" name={email ?? "?"} />
              <Text
                display={{ base: "none", md: "block" }}
                fontSize="sm"
                fontWeight="medium"
              >
                {email ?? "—"}
              </Text>
            </HStack>
          </MenuButton>
          <MenuList>
            <MenuItem
              onClick={() => {
                logout();
                nav("/login");
              }}
            >
              {t("common.logout")}
            </MenuItem>
          </MenuList>
        </Menu>
      </HStack>
    </Flex>
  );
}