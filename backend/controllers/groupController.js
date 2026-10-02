const mongoose = require('mongoose')
const Group = require('../models/Group')
const User = require('../models/User')
const Expense = require('../models/Expense')
const Settlement = require('../models/Settlement')

const isSameId = (left, right) => left && right && left.toString() === right.toString()

const groupWithMembers = (query) =>
  query
    .populate('members.user', 'name email avatar avatarColor upiId')
    .populate('createdBy', 'name email avatar avatarColor upiId')

const findGroup = async (groupId) => {
  if (!mongoose.Types.ObjectId.isValid(groupId)) {
    return null
  }
  return Group.findById(groupId)
}

const formatMembers = (group) =>
  (group.members || []).map((m) => {
    const obj = m.toObject ? m.toObject() : { ...m }
    return {
      ...obj,
      status: obj.status || 'active',
      role: obj.role || 'member',
      userId: obj.user,
    }
  })

const createGroup = async (request, response) => {
  try {
    const { name, description, currency } = request.body

    if (!name || !name.trim()) {
      return response.status(400).json({ message: 'Group name is required' })
    }

    const group = await Group.create({
      name: name.trim(),
      description,
      currency: currency || 'INR',
      createdBy: request.user._id,
      members: [{ user: request.user._id, role: 'admin', status: 'active' }],
    })

    await group.populate('members.user', 'name email avatar avatarColor upiId')
    await group.populate('createdBy', 'name email avatar avatarColor upiId')

    return response.status(201).json({
      group,
      members: formatMembers(group),
    })
  } catch (error) {
    console.error(`Group creation failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to create group' })
  }
}

const getUserGroups = async (request, response) => {
  try {
    const groups = await groupWithMembers(
      Group.find({ 'members.user': request.user._id }).sort({ createdAt: -1 })
    )
    const formatted = groups.map((g) => {
      const obj = g.toObject ? g.toObject() : { ...g }
      obj.memberCount = obj.members ? obj.members.length : 1
      return obj
    })
    return response.status(200).json({ groups: formatted })
  } catch (error) {
    console.error(`Fetching groups failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to fetch groups' })
  }
}

const getGroupById = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)

    if (!group) {
      return response.status(404).json({ message: 'Group not found' })
    }

    if (!group.members.some((member) => isSameId(member.user, request.user._id))) {
      return response.status(403).json({ message: 'You must be a group member' })
    }

    await group.populate('members.user', 'name email avatar avatarColor upiId')
    await group.populate('createdBy', 'name email avatar avatarColor upiId')

    const members = formatMembers(group)
    return response.status(200).json({
      group,
      members,
      balances: { balances: [], suggestions: [] },
    })
  } catch (error) {
    console.error(`Fetching group failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to fetch group' })
  }
}

const updateGroup = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!group.members.some((m) => isSameId(m.user, request.user._id))) {
      return response.status(403).json({ message: 'You must be a group member' })
    }

    const { name, description, currency } = request.body
    if (typeof name === 'string' && name.trim()) group.name = name.trim()
    if (description !== undefined) group.description = description
    if (currency !== undefined) group.currency = currency

    await group.save()
    await group.populate('members.user', 'name email avatar avatarColor upiId')
    await group.populate('createdBy', 'name email avatar avatarColor upiId')

    return response.status(200).json({ group, members: formatMembers(group) })
  } catch (error) {
    console.error(`Group update failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to update group' })
  }
}

const archiveGroup = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })

    const nextArchived = request.body.archived !== undefined ? Boolean(request.body.archived) : !group.archived
    group.archived = nextArchived
    await group.save()
    return response.status(200).json({ group })
  } catch (error) {
    return response.status(500).json({ message: 'Unable to update archive state' })
  }
}

const addMember = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) {
      return response.status(404).json({ message: 'Group not found' })
    }

    if (!group.members.some((member) => isSameId(member.user, request.user._id))) {
      return response.status(403).json({ message: 'You must be a group member' })
    }

    const email = typeof request.body.email === 'string' ? request.body.email.toLowerCase().trim() : ''
    let user = email ? await User.findOne({ email }) : null

    if (!user && email) {
      // Auto-provision guest / invited user
      const name = request.body.name || email.split('@')[0]
      user = await User.create({
        name,
        email,
        password: Math.random().toString(36).substring(2, 10),
      })
    }

    if (!user) {
      return response.status(400).json({ message: 'Valid user email is required' })
    }

    if (group.members.some((member) => isSameId(member.user, user._id))) {
      return response.status(400).json({ message: 'User is already a group member' })
    }

    group.members.push({ user: user._id, role: 'member', status: 'active' })
    await group.save()
    await group.populate('members.user', 'name email avatar avatarColor upiId')
    return response.status(200).json({ group, members: formatMembers(group) })
  } catch (error) {
    console.error(`Adding group member failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to add group member' })
  }
}

const addGuestMember = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })

    const name = typeof request.body.name === 'string' && request.body.name.trim() ? request.body.name.trim() : 'Guest'
    const guestEmail = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@splitmate.local`
    const guestUser = await User.create({
      name,
      email: guestEmail,
      password: Math.random().toString(36).slice(2, 12),
      avatarColor: '#16816d',
    })

    group.members.push({ user: guestUser._id, role: 'member', status: 'active' })
    await group.save()
    await group.populate('members.user', 'name email avatar avatarColor upiId')

    return response.status(201).json({ group, members: formatMembers(group) })
  } catch (error) {
    return response.status(500).json({ message: 'Unable to add guest member' })
  }
}

const removeMember = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) {
      return response.status(404).json({ message: 'Group not found' })
    }

    const memberId = request.params.userId || request.params.membershipId
    const targetMember = group.members.find((member) => isSameId(member.user, memberId) || isSameId(member._id, memberId))
    if (!targetMember) {
      return response.status(404).json({ message: 'Group member not found' })
    }

    const actualUserId = targetMember.user

    if (isSameId(group.createdBy, actualUserId)) {
      return response.status(400).json({ message: 'The group creator cannot be removed' })
    }

    group.members = group.members.filter((member) => !isSameId(member.user, actualUserId))
    await group.save()
    await group.populate('members.user', 'name email avatar avatarColor upiId')
    return response.status(200).json({ group, members: formatMembers(group) })
  } catch (error) {
    console.error(`Removing group member failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to remove group member' })
  }
}

const deleteGroup = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) {
      return response.status(404).json({ message: 'Group not found' })
    }

    if (!isSameId(group.createdBy, request.user._id)) {
      return response.status(403).json({ message: 'Only the creator can delete the group' })
    }

    await Expense.deleteMany({ group: group._id })
    await Settlement.deleteMany({ group: group._id })
    await group.deleteOne()
    return response.status(200).json({ message: 'Group deleted' })
  } catch (error) {
    console.error(`Group deletion failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to delete group' })
  }
}

const getGroupActivity = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })

    const expenses = await Expense.find({ group: group._id })
      .sort({ createdAt: -1 })
      .limit(25)
      .populate('paidBy', 'name email avatar avatarColor')
    const settlements = await Settlement.find({ group: group._id })
      .sort({ createdAt: -1 })
      .limit(25)
      .populate('from', 'name email avatar avatarColor')
      .populate('to', 'name email avatar avatarColor')

    const activity = [
      ...expenses.map((e) => ({
        _id: e._id,
        actorId: e.paidBy,
        message: `added expense "${e.description}" for ${e.amount}`,
        createdAt: e.createdAt || e.date,
      })),
      ...settlements.map((s) => ({
        _id: s._id,
        actorId: s.from,
        message: `settled ${s.amount} with ${s.to?.name || 'a member'}`,
        createdAt: s.settledAt || s.createdAt,
      })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    return response.status(200).json({ activity })
  } catch (error) {
    return response.status(500).json({ message: 'Unable to fetch activity' })
  }
}

const getGroupRecurring = async (request, response) => {
  return response.status(200).json({ recurring: [] })
}

const saveGroupRecurring = async (request, response) => {
  const recurring = {
    _id: new mongoose.Types.ObjectId(),
    ...request.body,
    createdAt: new Date(),
  }
  return response.status(201).json({ recurring })
}

const deleteGroupRecurring = async (request, response) => {
  return response.status(200).json({ message: 'Recurring rule deleted' })
}

const getGroupBudgets = async (request, response) => {
  return response.status(200).json({ budgets: [] })
}

const saveGroupBudget = async (request, response) => {
  const budget = {
    _id: new mongoose.Types.ObjectId(),
    ...request.body,
    createdAt: new Date(),
  }
  return response.status(201).json({ budget })
}

const deleteGroupBudget = async (request, response) => {
  return response.status(200).json({ message: 'Budget deleted' })
}

const getInvitationPreview = async (request, response) => {
  try {
    const { token } = request.params
    let group = await Group.findOne({ inviteCode: token }).populate('createdBy', 'name email avatar avatarColor')
    if (!group && mongoose.Types.ObjectId.isValid(token)) {
      group = await Group.findById(token).populate('createdBy', 'name email avatar avatarColor')
    }
    if (!group) return response.status(404).json({ message: 'Invalid invitation link' })

    return response.status(200).json({
      group: {
        _id: group._id,
        name: group.name,
        description: group.description,
        memberCount: group.members.length,
        createdBy: group.createdBy,
      },
    })
  } catch (error) {
    return response.status(500).json({ message: 'Unable to preview invitation' })
  }
}

const joinGroupByCode = async (request, response) => {
  try {
    const { token } = request.params
    let group = await Group.findOne({ inviteCode: token })
    if (!group && mongoose.Types.ObjectId.isValid(token)) {
      group = await Group.findById(token)
    }
    if (!group) return response.status(404).json({ message: 'Invalid invitation code' })

    if (!group.members.some((m) => isSameId(m.user, request.user._id))) {
      group.members.push({ user: request.user._id, role: 'member', status: 'active' })
      await group.save()
    }

    return response.status(200).json({ group })
  } catch (error) {
    return response.status(500).json({ message: 'Unable to join group' })
  }
}

module.exports = {
  addGuestMember,
  addMember,
  archiveGroup,
  createGroup,
  deleteGroup,
  deleteGroupBudget,
  deleteGroupRecurring,
  getGroupActivity,
  getGroupBudgets,
  getGroupById,
  getGroupRecurring,
  getInvitationPreview,
  getUserGroups,
  joinGroupByCode,
  removeMember,
  saveGroupBudget,
  saveGroupRecurring,
  updateGroup,
}