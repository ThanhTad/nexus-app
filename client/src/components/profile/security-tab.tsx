"use client";

import { useUser } from "@clerk/nextjs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z.string().min(8, "New password must be at least 8 characters."),
});

interface ClerkError {
  errors: {
    message: string;
    longMessage: string;
    code: string;
  }[];
}

function isClerkError(error: unknown): error is ClerkError {
  return (
    typeof error === "object" &&
    error !== null &&
    "errors" in error &&
    Array.isArray((error as ClerkError).errors) &&
    (error as ClerkError).errors.length > 0 &&
    typeof (error as ClerkError).errors[0] === "object" &&
    "message" in (error as ClerkError).errors[0]
  );
}

export const SecurityTab = () => {
  const { user, isLoaded } = useUser();

  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  if (!isLoaded || !user) {
    return <div>Đang tải...</div>;
  }

  const hasPassword = user.passwordEnabled;

  const onSubmitPassword = async (values: z.infer<typeof passwordSchema>) => {
    try {
      await user.updatePassword(values);
      toast.success("Password updated successfully!");
      form.reset();
    } catch (error: unknown) {
      console.error(error);
      if (isClerkError(error)) {
        toast.error(error.errors[0].message);
      } else if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Failed to update password. An unknown error occurred.");
      }
    }
  };

  return (
    <div className="space-y-6">
      {hasPassword && (
        <Card>
          <CardHeader>
            <CardTitle>Đổi mật khẩu</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmitPassword)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mật khẩu hiện tại</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mật khẩu mới</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting
                      ? "Đang đổi..."
                      : "Đổi mật khẩu"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Quản lý Email</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {user.emailAddresses.map((email) => (
            <div key={email.id} className="flex items-center justify-between">
              <div>
                <p>{email.emailAddress}</p>
                {user.primaryEmailAddressId === email.id && (
                  <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                    Primary
                  </span>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
