import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi } from "../api/user";
import i18n from "i18next";
import { useAuth } from "../auth/use-auth-hook";
import type { UserUpdateRequest, User } from "../types/user";
import type { ScholarBackground } from "../types/scholar";

// Query keys
export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  current: () => [...userKeys.all, "current"] as const,
  detail: (id: string) => [...userKeys.all, "detail", id] as const,
  background: (id: string) => [...userKeys.all, "background", id] as const,
  activity: (id: string) => [...userKeys.all, "activity", id] as const,
};

// The signed-in user's profile; no data while signed out, so nothing a
// signed-out visitor sees can come from an earlier session's token.
export const useCurrentUser = () => {
  const { isAuthenticated, currentUser, isLoading, getToken } = useAuth();
  return useQuery({
    queryKey: [...userKeys.current(), currentUser?.id ?? "public"],
    queryFn: async () => {
      if (!await getToken()) throw new Error(i18n.t("pages.errors.sessionExpired"));
      return userApi.getCurrentUser();
    },
    enabled: !isLoading && isAuthenticated && Boolean(currentUser?.id),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: (failureCount, error) => {
      // Don't retry on 401/403 errors (unauthorized/forbidden)
      if (error instanceof Error && (error.message.includes('401') || error.message.includes('403'))) {
        return false;
      }
      return failureCount < 3;
    },
  });
};

// Hook for user by ID
export const useUser = (userId: string) => {
  return useQuery({
    queryKey: userKeys.detail(userId),
    queryFn: () => userApi.getUserProfile(userId),
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000,
  });
};

// Hook for listing all users
export const useUsers = () => {
  return useQuery({
    queryKey: userKeys.lists(),
    queryFn: userApi.listUsers,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,
  });
};

// Mutation for updating user profile
export const useUpdateUserProfile = () => {
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();

  return useMutation({
    mutationFn: (updates: UserUpdateRequest) =>
      userApi.updateUserProfile(updates),
    onSuccess: (data) => {
      // Update current user cache
      queryClient.setQueryData([...userKeys.current(), currentUser?.id ?? "public"], (oldData: Record<string, unknown> | undefined) => {
        return {
          ...oldData,
          data: data.data,
        };
      });

      // Invalidate user lists that might be affected
      queryClient.invalidateQueries({
        queryKey: userKeys.lists(),
      });
    },
    onError: (error) => {
      console.error("Profile update failed:", error);
    },
  });
};

// Mutation for creating a new user
export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userData: Partial<User>) => userApi.createUser(userData),
    onSuccess: () => {
      // Invalidate user lists to show new user
      queryClient.invalidateQueries({
        queryKey: userKeys.lists(),
      });
    },
    onError: (error) => {
      console.error("User creation failed:", error);
    },
  });
};

// Mutation for deleting user account
export const useDeleteUserAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => userApi.deleteUserAccount(),
    onSuccess: () => {
      // Clear all user-related data from cache
      queryClient.removeQueries({
        queryKey: userKeys.current(),
      });

      // Invalidate user lists
      queryClient.invalidateQueries({
        queryKey: userKeys.lists(),
      });
    },
    onError: (error) => {
      console.error("Account deletion failed:", error);
    },
  });
};

// Helper hook to prefetch user data
export const usePrefetchUser = () => {
  const queryClient = useQueryClient();

  return (userId: string) => {
    queryClient.prefetchQuery({
      queryKey: userKeys.detail(userId),
      queryFn: () => userApi.getUserProfile(userId),
      staleTime: 2 * 60 * 1000,
    });
  };
};

// Set or remove the signed-in user's own photo. Reviewer lists show the same
// photo, so they are refreshed too.
export const useMyPhoto = () => {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: userKeys.current() });
    void queryClient.invalidateQueries({ queryKey: ["platform", "members"] });
  };
  return {
    upload: useMutation({ mutationFn: (photo: File) => userApi.uploadMyPhoto(photo), onSuccess: refresh }),
    remove: useMutation({ mutationFn: () => userApi.removeMyPhoto(), onSuccess: refresh }),
  };
};

// The signed-in user's scholarly background.
export const useMyBackground = () => {
  const { isAuthenticated, currentUser, isLoading } = useAuth();
  return useQuery({
    queryKey: userKeys.background(currentUser?.id ?? "public"),
    queryFn: () => userApi.getMyBackground(),
    enabled: !isLoading && isAuthenticated && Boolean(currentUser?.id),
  });
};

export const useSaveMyBackground = () => {
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  return useMutation({
    mutationFn: (background: ScholarBackground) => userApi.saveMyBackground(background),
    onSuccess: (saved) => {
      queryClient.setQueryData(userKeys.background(currentUser?.id ?? "public"), saved);
    },
  });
};

// Counts of the signed-in user's own activity.
export const useMyActivity = () => {
  const { isAuthenticated, currentUser, isLoading } = useAuth();
  return useQuery({
    queryKey: userKeys.activity(currentUser?.id ?? "public"),
    queryFn: () => userApi.getMyActivity(),
    enabled: !isLoading && isAuthenticated && Boolean(currentUser?.id),
  });
};
