import auth from "../../middlewares/auth";
import {UserRole} from "@prisma/client";
import express from "express";
import {noteController} from "./note.controller";


const router = express.Router();
router.post(
    '/create-note',
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    noteController.createNote
)

router.get("/get-all-notes",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    noteController.getAllNotes);

router.patch("/update-note/:id",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    noteController.updateNote);

router.delete("/delete-note/:id",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    noteController.deleteNote);

router.get("/get-single-note/:id",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    noteController.getSingleNote);

export const NoteRoutes = router;