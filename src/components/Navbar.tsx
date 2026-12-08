// src/components/Navbar.tsx
import { useEffect, useState } from "react";
import {
  Flex, HStack, IconButton, Menu, MenuButton,
  MenuList, MenuItem, Avatar, Text,
  useColorModeValue, Box, Progress, Tooltip,
} from "@chakra-ui/react";
import { HamburgerIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher }    from "./LanguageSwitcher";
import { ColorModeToggle }     from "./ColorModeToggle";
import { NotificationBell }    from "./NotificationBell";
import { useAuth }             from "../context/AuthContext";
import { useNavigate }         from "react-router-dom";
import { usersService }        from "../services/users.services";

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function QuotaIndicator() {
  const [used, setUsed] = useState(0);
  const [quota, setQuota] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    usersService.getMe()
      .then((me) => {
        if (cancelled) return;
        setUsed(me.storage_used_bytes);
        setQuota(me.storage_quota_bytes);
        setLoaded(true);
      })
      .catch(() => setLoaded(false));
    return () => { cancelled = true; };
  }, []);

  if (!loaded || quota === 0) return null;

  const pct = Math.min(100, (used / quota) * 100);
  const color = pct >= 90 ? "red" : pct >= 70 ? "orange" : "green";

  return (
    <Tooltip label={`${formatBytes(used)} / ${formatBytes(quota)} used`}>
      <Box w="110px" display={{ base: "none", lg: "block" }}>
        <Progress value={pct} size="xs" borderRadius="full" colorScheme={color} />
      </Box>
    </Tooltip>
  );
}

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
      <HStack>
        <IconButton
          aria-label="Open menu"
          variant="ghost"
          icon={<HamburgerIcon />}
          display={{ base: "inline-flex", md: "none" }}
          onClick={onOpenSidebar}
        />
      </HStack>

      <HStack spacing={3}>
        <QuotaIndicator />
        <LanguageSwitcher />
        <ColorModeToggle />
        <NotificationBell />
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